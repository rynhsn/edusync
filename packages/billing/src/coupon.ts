/** Aturan kupon langganan yang murni (tanpa database): normalisasi kode, kelayakan, dan hitung diskon. */

export type CouponKind = 'percent' | 'fixed';
export type CouponScope = 'registration' | 'renewal';

export interface CouponRule {
  kind: CouponKind;
  value: number;
  maxDiscount: number | null;
  appliesTo: 'registration' | 'renewal' | 'both';
  /** Kosong = semua tingkat murid. */
  tiers: readonly string[];
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
}

/** Kode tidak peduli huruf besar/kecil dan spasi di tepi; disimpan dan dicari dalam huruf besar. */
export const normalizeCouponCode = (raw: string) => raw.trim().toUpperCase();

export const COUPON_CODE_PATTERN = /^[A-Z0-9_-]{3,40}$/;

/**
 * Diskon dalam Rupiah bulat, tidak pernah negatif dan tidak pernah melebihi subtotal.
 * Persen dibulatkan ke bawah (sisa pecahan tidak diberikan); `maxDiscount` membatasi hasil.
 */
export function computeCouponDiscount(
  rule: Pick<CouponRule, 'kind' | 'value' | 'maxDiscount'>,
  subtotal: number,
): number {
  const base = Math.floor(subtotal);
  if (!Number.isFinite(base) || base <= 0) return 0;
  let discount = rule.kind === 'percent' ? Math.floor((base * rule.value) / 100) : Math.floor(rule.value);
  if (rule.maxDiscount != null) discount = Math.min(discount, rule.maxDiscount);
  return Math.max(0, Math.min(discount, base));
}

/** Apakah kupon boleh dipakai sekarang untuk jenis tagihan dan tingkat murid ini (kuota dicek terpisah, di DB). */
export function couponEligible(
  rule: CouponRule,
  ctx: { scope: CouponScope; tiers: readonly string[]; now?: Date },
): boolean {
  const now = ctx.now ?? new Date();
  if (!rule.active) return false;
  if (rule.startsAt && now < rule.startsAt) return false;
  if (rule.endsAt && now > rule.endsAt) return false;
  if (rule.appliesTo !== 'both' && rule.appliesTo !== ctx.scope) return false;
  // Semua unit dalam pesanan harus termasuk tingkat yang diizinkan.
  if (rule.tiers.length > 0 && !ctx.tiers.every((t) => rule.tiers.includes(t))) return false;
  return true;
}
