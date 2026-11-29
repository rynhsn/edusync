import { normalizeCouponCode } from '@edusync/billing';
import {
  and,
  auditLog,
  catalogItem,
  coupon,
  couponRedemption,
  type Db,
  desc,
  eq,
  foundation,
  inArray,
  invoice,
  sql,
  type Tx,
  user,
} from '@edusync/db';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { errorSchema, HttpError } from '../http-error';
import { requireStaff } from '../identity/guards';

const tag = ['Platform'];
const guarded = { 401: errorSchema, 403: errorSchema };
const iso = z.iso.datetime();

const couponSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  description: z.string(),
  kind: z.enum(['percent', 'fixed']),
  value: z.number().int().describe('Persen (1-100) atau Rupiah, sesuai `kind`'),
  maxDiscount: z.number().int().nullable().describe('Batas diskon Rupiah; null = tanpa batas'),
  appliesTo: z.enum(['registration', 'renewal', 'both']),
  tiers: z.array(z.string()).describe('Batasi ke tingkat murid ini; kosong = semua'),
  startsAt: iso.nullable(),
  endsAt: iso.nullable(),
  quotaTotal: z.number().int().nullable().describe('Kuota seluruh penebusan; null = tanpa batas'),
  quotaPerHolder: z.number().int().nullable().describe('Batas per pemilik/yayasan; null = tanpa batas'),
  usedCount: z
    .number()
    .int()
    .describe('Penebusan aktif (yang dikembalikan karena tagihan batal tidak dihitung)'),
  active: z.boolean(),
  createdAt: iso,
});

const couponBody = z.object({
  description: z.string().trim().max(200).default(''),
  kind: z.enum(['percent', 'fixed']),
  value: z.number().int().min(1).max(1_000_000_000),
  maxDiscount: z.number().int().min(1).max(1_000_000_000).nullable().default(null),
  appliesTo: z.enum(['registration', 'renewal', 'both']).default('both'),
  tiers: z.array(z.string().min(1).max(40)).max(20).default([]),
  startsAt: iso.nullable().default(null),
  endsAt: iso.nullable().default(null),
  quotaTotal: z.number().int().min(1).max(10_000_000).nullable().default(null),
  quotaPerHolder: z.number().int().min(1).max(10_000).nullable().default(null),
  active: z.boolean().default(true),
});
const codeSchema = z
  .string()
  .trim()
  .transform(normalizeCouponCode)
  .pipe(z.string().regex(/^[A-Z0-9_-]{3,40}$/, 'Kode 3-40 karakter: huruf, angka, garis, garis bawah.'));

const view = (c: typeof coupon.$inferSelect) => ({
  id: c.id,
  code: c.code,
  description: c.description,
  kind: c.kind,
  value: c.value,
  maxDiscount: c.maxDiscount,
  appliesTo: c.appliesTo,
  tiers: c.tiers,
  startsAt: c.startsAt?.toISOString() ?? null,
  endsAt: c.endsAt?.toISOString() ?? null,
  quotaTotal: c.quotaTotal,
  quotaPerHolder: c.quotaPerHolder,
  usedCount: c.usedCount,
  active: c.active,
  createdAt: c.createdAt.toISOString(),
});

type Body = z.infer<typeof couponBody>;
const dates = (b: Body) => ({
  tiers: [...new Set(b.tiers)],
  startsAt: b.startsAt ? new Date(b.startsAt) : null,
  endsAt: b.endsAt ? new Date(b.endsAt) : null,
});

/** Aturan lintas-kolom dan rujukan ke katalog; galat 400 dengan pesan yang bisa ditampilkan. */
async function assertRules(db: Db | Tx, b: Body, usedCount = 0) {
  if (b.kind === 'percent' && b.value > 100) {
    throw new HttpError(400, 'invalid_coupon_rule', 'Diskon persen tidak boleh lebih dari 100.');
  }
  if (b.startsAt && b.endsAt && new Date(b.endsAt) <= new Date(b.startsAt)) {
    throw new HttpError(400, 'invalid_coupon_rule', 'Akhir berlaku harus setelah awal berlaku.');
  }
  if (b.quotaTotal != null && b.quotaTotal < usedCount) {
    throw new HttpError(
      400,
      'invalid_coupon_rule',
      `Kuota tidak boleh di bawah pemakaian saat ini (${usedCount}).`,
    );
  }
  const tiers = [...new Set(b.tiers)];
  if (tiers.length > 0) {
    const found = await db
      .select({ key: catalogItem.key })
      .from(catalogItem)
      .where(and(eq(catalogItem.kind, 'tier'), inArray(catalogItem.key, tiers)));
    if (found.length !== tiers.length) {
      throw new HttpError(400, 'invalid_coupon_rule', 'Ada tingkat murid yang tidak ada di katalog.');
    }
  }
}

/** Kupon langganan platform: dikelola staf platform, dipakai pemilik yayasan saat mendaftar dan memperpanjang. */
export async function platformCouponRoutes(instance: FastifyInstance) {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const db = () => app.platformDb;

  app.get(
    '/v1/platform/coupons',
    {
      onRequest: [requireStaff('read_only')],
      schema: {
        tags: tag,
        summary: 'Daftar kupon langganan',
        description: 'Staf platform. Termasuk kupon nonaktif dan kedaluwarsa, terbaru lebih dulu.',
        response: { 200: z.array(couponSchema), ...guarded },
      },
    },
    async () => (await db().select().from(coupon).orderBy(desc(coupon.createdAt))).map(view),
  );

  app.post(
    '/v1/platform/coupons',
    {
      onRequest: [requireStaff('admin')],
      schema: {
        tags: tag,
        summary: 'Buat kupon langganan',
        description:
          'Staf platform (admin). Kode unik tanpa peduli huruf besar/kecil dan tidak bisa diubah setelah dibuat. ' +
          'Diskon dihitung dari total tagihan (sebelum kupon) dan dibulatkan ke bawah ke Rupiah bulat; tagihan akhir ' +
          'tidak pernah negatif. Diskon 100% membuat pendaftaran/perpanjangan langsung aktif tanpa pembayaran. ' +
          'Galat: invalid_coupon_rule (400), coupon_code_taken (409).',
        body: couponBody.extend({ code: codeSchema }),
        response: { 201: couponSchema, 400: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request, reply) => {
      const staffId = request.userId as string;
      const { code, ...b } = request.body;
      await assertRules(db(), b);
      const created = await db().transaction(async (tx) => {
        const [row] = await tx
          .insert(coupon)
          .values({ code, ...b, ...dates(b), createdBy: staffId })
          .onConflictDoNothing()
          .returning();
        if (!row) throw new HttpError(409, 'coupon_code_taken', 'Kode kupon itu sudah ada.');
        await tx.insert(auditLog).values({
          actorId: staffId,
          action: 'coupon.create',
          entityType: 'coupon',
          entityId: row.id,
          details: { code, ...b },
        });
        return row;
      });
      return reply.code(201).send(view(created));
    },
  );

  app.put(
    '/v1/platform/coupons/:id',
    {
      onRequest: [requireStaff('admin')],
      schema: {
        tags: tag,
        summary: 'Ubah kupon langganan',
        description:
          'Staf platform (admin). Seluruh aturan diganti (kode tetap). Tagihan yang sudah memakai kupon tidak berubah. ' +
          'Kuota tidak boleh di bawah pemakaian saat ini. Nonaktifkan kupon (`active: false`) untuk menghentikan ' +
          'pemakaian tanpa menghapus riwayatnya.',
        params: z.object({ id: z.uuid() }),
        body: couponBody,
        response: { 200: couponSchema, 400: errorSchema, 404: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const staffId = request.userId as string;
      const b = request.body;
      return db().transaction(async (tx) => {
        const [before] = await tx.select().from(coupon).where(eq(coupon.id, request.params.id)).for('update');
        if (!before) throw new HttpError(404, 'not_found', 'Kupon tidak ditemukan.');
        await assertRules(tx, b, before.usedCount);
        const [row] = await tx
          .update(coupon)
          .set({ ...b, ...dates(b), updatedAt: new Date() })
          .where(eq(coupon.id, before.id))
          .returning();
        await tx.insert(auditLog).values({
          actorId: staffId,
          action: 'coupon.update',
          entityType: 'coupon',
          entityId: before.id,
          details: { code: before.code, before: view(before), after: b },
        });
        return view(row as typeof before);
      });
    },
  );

  app.delete(
    '/v1/platform/coupons/:id',
    {
      onRequest: [requireStaff('admin')],
      schema: {
        tags: tag,
        summary: 'Hapus kupon langganan',
        description:
          'Staf platform (admin). Hanya kupon yang belum pernah ditebus; selain itu 409 `coupon_in_use` dan ' +
          'gunakan nonaktifkan agar riwayat penebusan tetap ada.',
        params: z.object({ id: z.uuid() }),
        response: { 200: z.object({ ok: z.literal(true) }), 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const staffId = request.userId as string;
      return db().transaction(async (tx) => {
        const [row] = await tx.select().from(coupon).where(eq(coupon.id, request.params.id)).for('update');
        if (!row) throw new HttpError(404, 'not_found', 'Kupon tidak ditemukan.');
        const [used] = await tx
          .select({ n: sql<number>`count(*)::int` })
          .from(couponRedemption)
          .where(eq(couponRedemption.couponId, row.id));
        if ((used?.n ?? 0) > 0) {
          throw new HttpError(409, 'coupon_in_use', 'Kupon sudah pernah ditebus. Nonaktifkan saja.');
        }
        await tx.delete(coupon).where(eq(coupon.id, row.id));
        await tx.insert(auditLog).values({
          actorId: staffId,
          action: 'coupon.delete',
          entityType: 'coupon',
          entityId: row.id,
          details: { code: row.code },
        });
        return { ok: true as const };
      });
    },
  );

  app.get(
    '/v1/platform/coupons/:id/redemptions',
    {
      onRequest: [requireStaff('read_only')],
      schema: {
        tags: tag,
        summary: 'Daftar penebusan sebuah kupon',
        description:
          'Staf platform. Terbaru lebih dulu, maksimal 500 baris. `released` = tagihan batal, kuota kembali.',
        params: z.object({ id: z.uuid() }),
        response: {
          200: z.array(
            z.object({
              id: z.uuid(),
              userName: z.string(),
              userEmail: z.string(),
              foundationName: z.string().nullable(),
              invoiceId: z.uuid(),
              invoiceStatus: z.enum(['open', 'paid', 'expired', 'void']),
              amount: z.number().int().describe('Potongan Rupiah'),
              status: z.enum(['active', 'released']),
              createdAt: iso,
            }),
          ),
          404: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const [c] = await db().select({ id: coupon.id }).from(coupon).where(eq(coupon.id, request.params.id));
      if (!c) throw new HttpError(404, 'not_found', 'Kupon tidak ditemukan.');
      const rows = await db()
        .select({
          id: couponRedemption.id,
          userName: user.name,
          userEmail: user.email,
          foundationName: foundation.name,
          invoiceId: couponRedemption.invoiceId,
          invoiceStatus: invoice.status,
          amount: couponRedemption.amount,
          status: couponRedemption.status,
          createdAt: couponRedemption.createdAt,
        })
        .from(couponRedemption)
        .innerJoin(user, eq(user.id, couponRedemption.userId))
        .innerJoin(invoice, eq(invoice.id, couponRedemption.invoiceId))
        .leftJoin(foundation, eq(foundation.id, couponRedemption.foundationId))
        .where(eq(couponRedemption.couponId, c.id))
        .orderBy(desc(couponRedemption.createdAt))
        .limit(500);
      return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
    },
  );
}
