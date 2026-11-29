import { describe, expect, it } from 'vitest';
import { type CouponRule, computeCouponDiscount, couponEligible, normalizeCouponCode } from './coupon';

const base: CouponRule = {
  kind: 'percent',
  value: 10,
  maxDiscount: null,
  appliesTo: 'both',
  tiers: [],
  startsAt: null,
  endsAt: null,
  active: true,
};

describe('computeCouponDiscount', () => {
  it('persen dibulatkan ke bawah ke Rupiah bulat', () => {
    expect(computeCouponDiscount({ kind: 'percent', value: 15, maxDiscount: null }, 99_999)).toBe(14_999);
    expect(computeCouponDiscount({ kind: 'percent', value: 33, maxDiscount: null }, 100)).toBe(33);
  });
  it('maks diskon membatasi hasil', () => {
    expect(computeCouponDiscount({ kind: 'percent', value: 50, maxDiscount: 20_000 }, 200_000)).toBe(20_000);
  });
  it('nominal tetap tidak melebihi subtotal; 100% = gratis; tidak pernah negatif', () => {
    expect(computeCouponDiscount({ kind: 'fixed', value: 500_000, maxDiscount: null }, 300_000)).toBe(
      300_000,
    );
    expect(computeCouponDiscount({ kind: 'percent', value: 100, maxDiscount: null }, 300_000)).toBe(300_000);
    expect(computeCouponDiscount({ kind: 'percent', value: 10, maxDiscount: null }, 0)).toBe(0);
    expect(computeCouponDiscount({ kind: 'fixed', value: 10, maxDiscount: null }, -5)).toBe(0);
    expect(computeCouponDiscount({ kind: 'fixed', value: 10, maxDiscount: null }, Number.NaN)).toBe(0);
  });
  it('subtotal pecahan dibulatkan ke bawah dahulu', () => {
    expect(computeCouponDiscount({ kind: 'percent', value: 100, maxDiscount: null }, 1000.9)).toBe(1000);
  });
});

describe('couponEligible', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  const ok = (
    rule: Partial<CouponRule>,
    scope: 'registration' | 'renewal' = 'registration',
    tiers = ['t300'],
  ) => couponEligible({ ...base, ...rule }, { scope, tiers, now });

  it('menolak nonaktif dan di luar periode', () => {
    expect(ok({})).toBe(true);
    expect(ok({ active: false })).toBe(false);
    expect(ok({ startsAt: new Date('2026-12-02T00:00:00Z') })).toBe(false);
    expect(ok({ endsAt: new Date('2026-11-30T00:00:00Z') })).toBe(false);
  });
  it('menghormati jenis tagihan dan batas tingkat', () => {
    expect(ok({ appliesTo: 'renewal' })).toBe(false);
    expect(ok({ appliesTo: 'renewal' }, 'renewal')).toBe(true);
    expect(ok({ tiers: ['t100'] })).toBe(false);
    expect(ok({ tiers: ['t300', 't100'] })).toBe(true);
    expect(ok({ tiers: ['t300'] }, 'registration', ['t300', 't100'])).toBe(false);
  });
});

describe('normalizeCouponCode', () => {
  it('huruf besar dan tanpa spasi tepi', () => expect(normalizeCouponCode('  hemat-10 ')).toBe('HEMAT-10'));
});
