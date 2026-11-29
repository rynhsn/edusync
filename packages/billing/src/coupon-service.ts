import { and, coupon, couponRedemption, type Db, eq, or, sql, type Tx } from '@edusync/db';
import {
  type CouponRule,
  type CouponScope,
  computeCouponDiscount,
  couponEligible,
  normalizeCouponCode,
} from './coupon';
import { DomainError } from './errors';

/** Satu pesan untuk semua penyebab (tak ada, nonaktif, kedaluwarsa, habis, tak berlaku) agar kode tak bisa ditebak. */
export const COUPON_INVALID_MESSAGE = 'Kode kupon tidak valid atau tidak berlaku untuk pesanan ini.';
const invalid = () => new DomainError(400, 'invalid_coupon', COUPON_INVALID_MESSAGE);

export interface CouponOrder {
  code: string;
  scope: CouponScope;
  tiers: string[];
  subtotal: number;
  userId: string;
  foundationId?: string | null;
}

export interface CouponApplied {
  couponId: string;
  code: string;
  description: string;
  kind: 'percent' | 'fixed';
  value: number;
  discount: number;
  total: number;
}

const toRule = (c: typeof coupon.$inferSelect): CouponRule => ({
  kind: c.kind,
  value: c.value,
  maxDiscount: c.maxDiscount,
  appliesTo: c.appliesTo,
  tiers: c.tiers,
  startsAt: c.startsAt,
  endsAt: c.endsAt,
  active: c.active,
});

/**
 * Periksa kupon untuk satu pesanan dan hitung diskonnya. Dengan `lock`, baris kupon dikunci sampai transaksi selesai sehingga cek kuota
 * dan penebusan berikutnya tidak bisa disalip transaksi lain. Tanpa `lock` hanya untuk pratinjau.
 */
async function loadEligible(db: Db | Tx, order: Omit<CouponOrder, 'subtotal'>, lock: boolean) {
  const q = db
    .select()
    .from(coupon)
    .where(eq(coupon.code, normalizeCouponCode(order.code)));
  const [c] = await (lock ? q.for('update') : q);
  if (!c || !couponEligible(toRule(c), { scope: order.scope, tiers: order.tiers })) throw invalid();
  if (c.quotaTotal != null && c.usedCount >= c.quotaTotal) throw invalid();
  if (c.quotaPerHolder != null) {
    const holder = order.foundationId
      ? or(eq(couponRedemption.userId, order.userId), eq(couponRedemption.foundationId, order.foundationId))
      : eq(couponRedemption.userId, order.userId);
    const [row] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(couponRedemption)
      .where(and(eq(couponRedemption.couponId, c.id), eq(couponRedemption.status, 'active'), holder));
    if ((row?.n ?? 0) >= c.quotaPerHolder) throw invalid();
  }
  return c;
}

const summary = (c: typeof coupon.$inferSelect) => ({
  couponId: c.id,
  code: c.code,
  description: c.description,
  kind: c.kind,
  value: c.value,
});

export async function evaluateCoupon(db: Db | Tx, order: CouponOrder, lock = false): Promise<CouponApplied> {
  const c = await loadEligible(db, order, lock);
  const discount = computeCouponDiscount(c, order.subtotal);
  if (discount <= 0) throw invalid();
  return { ...summary(c), discount, total: order.subtotal - discount };
}

/** Pratinjau untuk pembeli: tanpa kunci; tanpa `subtotal`, hanya ringkasan kupon (diskon dan total null). */
export async function previewCoupon(db: Db, order: Omit<CouponOrder, 'subtotal'> & { subtotal?: number }) {
  if (order.subtotal == null) {
    return { ...summary(await loadEligible(db, order, false)), discount: null, total: null };
  }
  return evaluateCoupon(db, { ...order, subtotal: order.subtotal });
}

/** Catat penebusan untuk tagihan yang baru dibuat. Naikkan pemakaian secara atomik; kuota habis = gagal. */
export async function recordRedemption(
  tx: Tx,
  r: { couponId: string; userId: string; foundationId?: string | null; invoiceId: string; amount: number },
) {
  const bumped = await tx
    .update(coupon)
    .set({ usedCount: sql`${coupon.usedCount} + 1` })
    .where(
      and(
        eq(coupon.id, r.couponId),
        sql`(${coupon.quotaTotal} is null or ${coupon.usedCount} < ${coupon.quotaTotal})`,
      ),
    )
    .returning({ id: coupon.id });
  if (bumped.length === 0) throw invalid();
  await tx.insert(couponRedemption).values({
    couponId: r.couponId,
    userId: r.userId,
    foundationId: r.foundationId ?? null,
    invoiceId: r.invoiceId,
    amount: r.amount,
  });
}

/** Tagihan batal/kedaluwarsa: kembalikan kuota. Aman dipanggil berulang dan untuk tagihan tanpa kupon. */
export async function releaseCoupon(tx: Tx, invoiceId: string) {
  const released = await tx
    .update(couponRedemption)
    .set({ status: 'released', releasedAt: new Date() })
    .where(and(eq(couponRedemption.invoiceId, invoiceId), eq(couponRedemption.status, 'active')))
    .returning({ couponId: couponRedemption.couponId });
  for (const { couponId } of released) {
    await tx
      .update(coupon)
      .set({ usedCount: sql`greatest(${coupon.usedCount} - 1, 0)` })
      .where(eq(coupon.id, couponId));
  }
}

/** Baris tagihan negatif untuk diskon. */
export const couponLine = (code: string, discount: number) => ({
  key: 'coupon',
  name: `Kupon ${code}`,
  amount: -discount,
});
