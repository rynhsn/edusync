import { randomUUID } from 'node:crypto';
import { DEFAULT_BILLING_SETTINGS, quoteUnits, type UnitSelection } from '@edusync/contracts';
import {
  and,
  auditLog,
  changeOrder,
  type Db,
  entitlement,
  eq,
  foundationOwner,
  inArray,
  invoice,
  isNull,
  loadBillingSettings,
  loadCatalog,
  loadPresets,
  lt,
  school,
  sql,
  subscription,
  type Tx,
  user,
} from '@edusync/db';
import { enqueue, QUEUES } from '@edusync/jobs';
import { couponLine, evaluateCoupon, recordRedemption, releaseCoupon } from './coupon-service';
import { queueLifecycleNotice } from './notices';
import type { PaymentProvider } from './provider';

/** Bawaan; nilai yang berlaku dibaca dari pengaturan platform 'billing' (loadBillingSettings). */
export const GRACE_DAYS = DEFAULT_BILLING_SETTINGS.graceDays;
export const RENEWAL_LEAD_DAYS = DEFAULT_BILLING_SETTINGS.renewalLeadDays;

const DAY = 86_400_000;
const DEFAULT_WEB_URL = 'http://localhost:3000';

export const addMonths = (from: Date, months: number) => {
  const d = new Date(from);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
};

/**
 * Perpanjangan dibayar: periode berikutnya disambung dari akhir periode saat ini (bukan dari hari bayar,
 * agar membayar lebih awal tidak menghilangkan waktu), hak modul diperpanjang, dan unit yang
 * ditangguhkan karena tagihan dibuka kembali. Penangguhan oleh staf tidak disentuh.
 */
export async function applyRenewal(
  tx: Tx,
  inv: typeof invoice.$inferSelect,
  now = new Date(),
  opts: { webUrl?: string } = {},
) {
  const foundationId = inv.foundationId as string;
  const [sub] = await tx
    .select()
    .from(subscription)
    .where(eq(subscription.foundationId, foundationId))
    .for('update');
  if (!sub) throw new Error('Langganan tidak ditemukan untuk yayasan ini');

  const start = sub.currentPeriodEnd > now ? sub.currentPeriodEnd : now;
  const end = addMonths(start, sub.period === 'yearly' ? 12 : 1);
  await tx
    .update(subscription)
    .set({ status: 'active', currentPeriodStart: start, currentPeriodEnd: end })
    .where(eq(subscription.id, sub.id));
  await tx.update(invoice).set({ status: 'paid', paidAt: now }).where(eq(invoice.id, inv.id));

  const schools = await tx
    .select({ id: school.id })
    .from(school)
    .where(eq(school.foundationId, foundationId));
  const ids = schools.map((s) => s.id);
  if (ids.length > 0) {
    // Modul yang sudah lepas pada periode lalu dibuang agar tidak hidup lagi oleh perpanjangan.
    await tx
      .delete(entitlement)
      .where(and(inArray(entitlement.schoolId, ids), lt(entitlement.validUntil, sub.currentPeriodEnd)));
    await tx.update(entitlement).set({ validUntil: end }).where(inArray(entitlement.schoolId, ids));
    // Penurunan terjadwal: modul yang dilepas berlaku sampai akhir periode lama, tingkat baru berlaku sekarang.
    const scheduled = await tx
      .select()
      .from(changeOrder)
      .where(and(eq(changeOrder.foundationId, foundationId), eq(changeOrder.status, 'scheduled')))
      .for('update');
    for (const order of scheduled) {
      if (!order.schoolId) continue;
      const remove = order.payload.removeModules ?? [];
      if (remove.length > 0) {
        await tx
          .update(entitlement)
          .set({ validUntil: sub.currentPeriodEnd })
          .where(and(eq(entitlement.schoolId, order.schoolId), inArray(entitlement.moduleKey, remove)));
      }
      if (order.payload.tier) {
        await tx.update(school).set({ studentTier: order.payload.tier }).where(eq(school.id, order.schoolId));
      }
      if (order.payload.preset !== undefined) {
        await tx
          .update(school)
          .set({ planPreset: order.payload.preset })
          .where(eq(school.id, order.schoolId));
      }
      await tx.update(changeOrder).set({ status: 'applied' }).where(eq(changeOrder.id, order.id));
    }
    await tx
      .update(school)
      .set({ status: 'active', suspendedReason: null, suspendedNote: null, suspendedAt: null })
      .where(and(inArray(school.id, ids), eq(school.suspendedReason, 'billing')));
  }
  await tx.insert(auditLog).values({
    action: 'subscription.renewed',
    entityType: 'subscription',
    entityId: sub.id,
    details: { invoiceId: inv.id, foundationId, periodEnd: end.toISOString() },
  });

  // Hanya perpanjangan yang menyelamatkan langganan telat (masa tenggang/ditangguhkan) yang diberi kabar
  // "aktif kembali"; perpanjangan biasa sebelum jatuh tempo cukup dengan tagihan dan bukti bayar.
  if (sub.status !== 'active') {
    await queueLifecycleNotice(tx, 'reactivated', {
      foundationId,
      periodEnd: end,
      graceDays: 0,
      webUrl: opts.webUrl ?? DEFAULT_WEB_URL,
    });
  }
}

/** Syarat invoice terbuka milik perpanjangan: bukan pendaftaran dan bukan pesanan perubahan paket. */
const openRenewal = (foundationId: string) =>
  and(
    eq(invoice.foundationId, foundationId),
    isNull(invoice.registrationId),
    eq(invoice.status, 'open'),
    sql`not exists (select 1 from change_order c where c.invoice_id = ${invoice.id})`,
  );

/**
 * Buat invoice perpanjangan satu langganan bila belum ada yang terbuka. Penurunan terjadwal ikut diperhitungkan
 * sehingga tagihan memuat paket periode berikutnya. Mengembalikan invoice yang dipakai dan apakah baru dibuat.
 */
export async function createRenewalInvoice(
  db: Db,
  provider: PaymentProvider,
  subscriptionId: string,
  opts: {
    skipLocked?: boolean;
    payer?: { id?: string; name: string; email: string };
    /** Kupon (hanya bersama `payer.id`): menggantikan tagihan terbuka tanpa kupon dengan yang berdiskon. */
    couponCode?: string | undefined;
    webUrl?: string | undefined;
  } = {},
) {
  const settings = await loadBillingSettings(db);
  const result = await db.transaction(async (tx) => {
    const [sub] = await tx
      .select()
      .from(subscription)
      .where(eq(subscription.id, subscriptionId))
      .for('update', opts.skipLocked ? { skipLocked: true } : {});
    if (!sub) return null;

    const [open] = await tx.select().from(invoice).where(openRenewal(sub.foundationId));
    if (open) {
      if (!opts.couponCode || !opts.payer?.id) return { existing: open };
      // Kode kupon diberikan: tagihan terbuka diganti yang berdiskon (harga di penyedia pembayaran tak bisa diubah).
      // Bila kode ternyata tak berlaku, galat membatalkan seluruh transaksi dan tagihan lama tetap utuh.
      await tx.update(invoice).set({ status: 'void' }).where(eq(invoice.id, open.id));
      await releaseCoupon(tx, open.id);
    }

    const schools = await tx.select().from(school).where(eq(school.foundationId, sub.foundationId));
    const ents = await tx
      .select({ schoolId: entitlement.schoolId, moduleKey: entitlement.moduleKey })
      .from(entitlement)
      .where(
        inArray(
          entitlement.schoolId,
          schools.map((s) => s.id),
        ),
      );
    const scheduled = await tx
      .select()
      .from(changeOrder)
      .where(and(eq(changeOrder.foundationId, sub.foundationId), eq(changeOrder.status, 'scheduled')));
    const units: (UnitSelection & { name: string })[] = schools.map((s) => {
      const plan = scheduled.find((o) => o.schoolId === s.id)?.payload;
      return {
        name: s.name,
        tier: plan?.tier ?? s.studentTier,
        preset: plan?.preset !== undefined ? plan.preset : s.planPreset,
        modules: ents
          .filter((e) => e.schoolId === s.id && !plan?.removeModules?.includes(e.moduleKey))
          .map((e) => e.moduleKey),
      };
    });
    const quote = quoteUnits(await loadCatalog(db, { includeInactive: true }), units, sub.period, {
      yearlyMonths: settings.yearlyMonths,
      presets: await loadPresets(db, { includeInactive: true }),
      lenientPreset: true,
    });

    const [first] = await tx
      .select({ name: user.name, email: user.email })
      .from(foundationOwner)
      .innerJoin(user, eq(user.id, foundationOwner.userId))
      .where(eq(foundationOwner.foundationId, sub.foundationId))
      .orderBy(foundationOwner.createdAt)
      .limit(1);
    const owner = opts.payer ?? first;
    if (!owner) return null;

    const applied =
      opts.couponCode && opts.payer?.id
        ? await evaluateCoupon(
            tx,
            {
              code: opts.couponCode,
              scope: 'renewal',
              tiers: units.map((u) => u.tier),
              subtotal: quote.total,
              userId: opts.payer.id,
              foundationId: sub.foundationId,
            },
            true,
          )
        : null;
    const amount = applied ? applied.total : quote.total;

    const orderId = `ren-${randomUUID()}`;
    const [inv] = await tx
      .insert(invoice)
      .values({
        foundationId: sub.foundationId,
        amount,
        provider: provider.name,
        providerRef: orderId,
        lines: applied ? [...quote.lines, couponLine(applied.code, applied.discount)] : quote.lines,
        dueAt: sub.currentPeriodEnd,
      })
      .returning();
    if (applied) {
      await recordRedemption(tx, {
        couponId: applied.couponId,
        userId: opts.payer?.id as string,
        foundationId: sub.foundationId,
        invoiceId: inv!.id,
        amount: applied.discount,
      });
    }
    // Tagihan 0 (kupon 100%): perpanjang langsung lewat jalur perpanjangan yang sama.
    if (amount === 0) {
      await applyRenewal(tx, inv!, new Date(), opts.webUrl ? { webUrl: opts.webUrl } : {});
      return { free: true as const, inv: { ...inv!, status: 'paid' as const, paidAt: new Date() } };
    }
    return { inv: inv!, owner, orderId, amount, periodEnd: sub.currentPeriodEnd };
  });
  if (!result) return null;
  if ('existing' in result) return { invoice: result.existing, created: false };
  if ('free' in result) return { invoice: result.inv, created: true };

  // Penyedia dipanggil di luar transaksi; bila gagal, invoice dibatalkan dan dicoba lagi pada putaran berikutnya.
  try {
    const { paymentUrl } = await provider.createCharge({
      orderId: result.orderId,
      amount: result.amount,
      customer: { name: result.owner.name, email: result.owner.email },
      description: 'Perpanjangan langganan Edusync',
      returnPath: '/account/billing',
    });
    await db.transaction(async (tx) => {
      await tx.update(invoice).set({ paymentUrl }).where(eq(invoice.id, result.inv.id));
      await enqueue(tx, QUEUES.emailSend, {
        to: result.owner.email,
        subject: 'Tagihan perpanjangan Edusync',
        text:
          `Halo ${result.owner.name},

Langganan Edusync Anda berakhir pada ${result.periodEnd.toISOString().slice(0, 10)}.
` +
          `Tagihan perpanjangan: Rp ${result.amount.toLocaleString('id-ID')}.

Bayar di: ${paymentUrl}

` +
          `Bila terlambat lebih dari ${settings.graceDays} hari, akses sekolah akan dihentikan sementara dan dibuka lagi setelah dibayar.`,
      });
    });
    return { invoice: { ...result.inv, paymentUrl }, created: true };
  } catch (error) {
    console.error('[billing] gagal membuat tagihan perpanjangan', error);
    await db.transaction(async (tx) => {
      await tx.update(invoice).set({ status: 'void' }).where(eq(invoice.id, result.inv.id));
      await releaseCoupon(tx, result.inv.id);
    });
    return null;
  }
}

/**
 * Buat invoice perpanjangan untuk langganan yang periodenya hampir habis dan belum punya invoice terbuka.
 * Aman dijalankan berulang dan oleh banyak worker sekaligus (SKIP LOCKED).
 */
export async function createRenewalInvoices(db: Db, provider: PaymentProvider, now = new Date()) {
  const settings = await loadBillingSettings(db);
  const due = new Date(now.getTime() + settings.renewalLeadDays * DAY);
  const candidates = await db
    .select({ id: subscription.id })
    .from(subscription)
    .where(
      and(
        inArray(subscription.status, ['active', 'past_due', 'suspended']),
        lt(subscription.currentPeriodEnd, due),
      ),
    );

  let created = 0;
  for (const { id } of candidates) {
    const result = await createRenewalInvoice(db, provider, id, { skipLocked: true });
    if (result?.created) created++;
  }
  return created;
}

/**
 * Perbarui status langganan menurut tanggal: lewat jatuh tempo menjadi past_due (masa tenggang, sekolah tetap
 * jalan), lewat masa tenggang menjadi suspended dan semua unit ditangguhkan karena tagihan.
 */
export async function sweepSubscriptions(db: Db, now = new Date(), opts: { webUrl?: string } = {}) {
  const webUrl = opts.webUrl ?? DEFAULT_WEB_URL;
  const { graceDays } = await loadBillingSettings(db);

  // Peralihan status dan email pemberitahuannya satu transaksi: baris yang sudah beralih tidak terpilih
  // lagi pada putaran berikutnya, jadi email terkirim tepat sekali per peralihan.
  const pastDue = await db.transaction(async (tx) => {
    const rows = await tx
      .update(subscription)
      .set({ status: 'past_due' })
      .where(and(eq(subscription.status, 'active'), lt(subscription.currentPeriodEnd, now)))
      .returning({ foundationId: subscription.foundationId, periodEnd: subscription.currentPeriodEnd });
    for (const r of rows) {
      await queueLifecycleNotice(tx, 'past_due', {
        foundationId: r.foundationId,
        periodEnd: r.periodEnd,
        graceDays,
        webUrl,
      });
    }
    return rows;
  });

  const cutoff = new Date(now.getTime() - graceDays * DAY);
  let suspendedSchools = 0;
  const suspendedFoundations = await db.transaction(async (tx) => {
    const toSuspend = await tx
      .update(subscription)
      .set({ status: 'suspended' })
      .where(and(eq(subscription.status, 'past_due'), lt(subscription.currentPeriodEnd, cutoff)))
      .returning({ foundationId: subscription.foundationId, periodEnd: subscription.currentPeriodEnd });
    for (const { foundationId, periodEnd } of toSuspend) {
      const rows = await tx
        .update(school)
        .set({ status: 'suspended', suspendedReason: 'billing', suspendedNote: null, suspendedAt: now })
        .where(and(eq(school.foundationId, foundationId), eq(school.status, 'active')))
        .returning({ id: school.id });
      suspendedSchools += rows.length;
      await tx.insert(auditLog).values({
        action: 'subscription.suspended',
        entityType: 'foundation',
        entityId: foundationId,
        details: { reason: 'billing', schools: rows.length },
      });
      await queueLifecycleNotice(tx, 'suspended', { foundationId, periodEnd, graceDays, webUrl });
    }
    return toSuspend.length;
  });
  return { pastDue: pastDue.length, suspendedFoundations, suspendedSchools };
}

/** Dipakai tes dan konsol staf: apakah modul masih berlaku pada waktu tertentu. */
export const entitlementActive = (validUntil: Date, now = new Date()) => validUntil > now;
