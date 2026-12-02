import {
  type BillingPeriod,
  type BundlePreset,
  type CatalogItem,
  isCoreModule,
  type Quote,
  QuoteError,
  quoteUnit,
  withRequirements,
} from '@edusync/contracts';
import { applyBundle, keepBundle } from './bundle-logic';

/** Tingkat murid terkecil yang muat `students`; tingkat tanpa batas dipakai terakhir. Null = di luar katalog. */
export function tierForStudents(items: readonly CatalogItem[], students: number): CatalogItem | null {
  const tiers = items.filter((i) => i.kind === 'tier').sort((a, b) => a.sort - b.sort);
  return (
    tiers.find((t) => t.maxStudents != null && students <= t.maxStudents) ??
    tiers.find((t) => t.maxStudents == null) ??
    null
  );
}

export interface Selection {
  students: number;
  modules: readonly string[];
  preset: string | null;
}

/** Modul dipilih/dilepas; paket gugur bila modul isinya dilepas (sama dengan form daftar). */
export function toggleModule(
  sel: Selection,
  key: string,
  on: boolean,
  presets: readonly BundlePreset[],
  items: readonly CatalogItem[],
): Selection {
  const modules = on ? [...sel.modules, key] : sel.modules.filter((m) => m !== key);
  return { ...sel, modules, preset: keepBundle(modules, sel.preset, presets, items) };
}

export function choosePreset(
  sel: Selection,
  key: string | null,
  presets: readonly BundlePreset[],
  items: readonly CatalogItem[],
): Selection {
  const preset = presets.find((p) => p.key === key);
  return preset
    ? { ...sel, preset: preset.key, modules: applyBundle(sel.modules, preset, items) }
    : { ...sel, preset: null };
}

/** Harga satu unit per periode memakai quoteUnit; null bila jumlah murid di luar tingkat mana pun. */
export function estimate(
  items: readonly CatalogItem[],
  presets: readonly BundlePreset[],
  sel: Selection,
  period: BillingPeriod,
  yearlyMonths: number,
): { tier: CatalogItem; quote: Quote } | null {
  const tier = tierForStudents(items, sel.students);
  if (!tier) return null;
  try {
    const quote = quoteUnit(
      items,
      { modules: sel.modules, tier: tier.key, preset: sel.preset },
      period,
      undefined,
      { presets, yearlyMonths },
    );
    return { tier, quote };
  } catch (e) {
    if (e instanceof QuoteError) return null;
    throw e;
  }
}

/** Alamat daftar yang membawa pilihan; dibaca balik oleh `parseRegisterQuery`. */
export function registerHref(
  tier: string | null,
  sel: Pick<Selection, 'modules' | 'preset'>,
  period: BillingPeriod,
) {
  const q = new URLSearchParams();
  if (tier) q.set('tier', tier);
  if (sel.preset) q.set('preset', sel.preset);
  const modules = sel.modules.filter((m) => !isCoreModule(m));
  if (modules.length > 0) q.set('modules', modules.join(','));
  if (period === 'yearly') q.set('period', 'yearly');
  const s = q.toString();
  return s ? `/register?${s}` : '/register';
}

export interface RegisterPrefill {
  tier: string | null;
  preset: string | null;
  modules: string[];
  period: BillingPeriod | null;
}

/** Baca pilihan dari query dan buang apa pun yang tidak ada di katalog (query datang dari luar). */
export function parseRegisterQuery(
  search: string,
  items: readonly CatalogItem[],
  presets: readonly BundlePreset[],
): RegisterPrefill {
  const q = new URLSearchParams(search);
  const tierKey = q.get('tier');
  const tier = items.some((i) => i.kind === 'tier' && i.key === tierKey) ? tierKey : null;
  const known = new Set(items.filter((i) => i.kind === 'module').map((i) => i.key));
  const asked = (q.get('modules') ?? '').split(',').filter((m) => known.has(m));
  const preset = presets.find((p) => p.key === q.get('preset')) ?? null;
  const modules = withRequirements(preset ? [...asked, ...preset.modules] : asked, items);
  return {
    tier,
    preset: preset && keepBundle(modules, preset.key, presets, items),
    modules,
    period: q.get('period') === 'yearly' ? 'yearly' : null,
  } as RegisterPrefill;
}

/** Harga per bulan paket pada tingkat murid terkecil ("mulai dari"); null bila tak bisa dihitung. */
export function presetStartPrice(
  items: readonly CatalogItem[],
  presets: readonly BundlePreset[],
  key: string,
  yearlyMonths = 10,
): number | null {
  const preset = presets.find((p) => p.key === key);
  if (!preset) return null;
  const r = estimate(
    items,
    presets,
    { students: 1, modules: preset.modules, preset: key },
    'monthly',
    yearlyMonths,
  );
  return r?.quote.total ?? null;
}
