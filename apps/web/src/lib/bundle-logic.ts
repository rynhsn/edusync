import { type BundlePreset, type CatalogItem, withRequirements } from '@edusync/contracts';

/** Memilih paket mengisi modulnya (beserta syarat) tanpa membuang pilihan lain. */
export function applyBundle(
  modules: readonly string[],
  preset: Pick<BundlePreset, 'modules'>,
  items: readonly CatalogItem[],
): string[] {
  return withRequirements([...modules, ...preset.modules], items);
}

/** Paket tetap berlaku hanya selama semua modul isinya masih terpilih; kalau tidak, kembali ke harga per modul. */
export function keepBundle(
  modules: readonly string[],
  presetKey: string | null | undefined,
  presets: readonly Pick<BundlePreset, 'key' | 'modules'>[],
  items: readonly CatalogItem[],
): string | null {
  const preset = presets.find((p) => p.key === presetKey);
  if (!preset) return null;
  const have = new Set(withRequirements(modules, items));
  return preset.modules.every((m) => have.has(m)) ? preset.key : null;
}

/** Hanya paket berharga yang ditawarkan sebagai kartu paket (paket tanpa harga tidak memberi diskon). */
export function sellablePresets<T extends { priceMonthly: number | null }>(
  plans: readonly T[],
): (T & { priceMonthly: number })[] {
  return plans.filter((p): p is T & { priceMonthly: number } => p.priceMonthly !== null);
}

export interface LineInfo {
  kind: 'core' | 'bundle' | 'multiplier' | 'module';
  /** Kunci tanpa awalan unit. */
  key: string;
  /** Awalan nama unit (pendaftaran banyak unit), tanpa titik dua; kosong bila tidak ada. */
  prefix: string;
  /** Nama bawaan dari server: nama paket, atau kosong. */
  name: string;
  /** Pengali tampil gaya Indonesia (mis. "1,6") untuk baris pengali. */
  factor: string;
  /** Baris kredit (selisih negatif pada perubahan paket). */
  credit: boolean;
}

/** Uraikan satu baris penawaran dari server menjadi bagian yang bisa diterjemahkan. */
export function describeLine(line: { key: string; name: string }, tierKeys: readonly string[]): LineInfo {
  const at = line.key.indexOf(': ');
  const prefix = at >= 0 ? line.key.slice(0, at) : '';
  const key = at >= 0 ? line.key.slice(at + 2) : line.key;
  const credit = line.name.slice(prefix ? prefix.length + 2 : 0).startsWith('Kredit: ');
  const bare = line.name
    .slice(prefix ? prefix.length + 2 : 0)
    .replace(/^Kredit: /, '')
    .replace(/^Paket /, '');
  const factor = /×([\d,.]+)$/.exec(line.name)?.[1] ?? '';
  const kind =
    key === 'core'
      ? 'core'
      : key.startsWith('preset:')
        ? 'bundle'
        : tierKeys.includes(key)
          ? 'multiplier'
          : 'module';
  return {
    kind,
    key: key.startsWith('preset:') ? key.slice(7) : key,
    prefix,
    name: kind === 'bundle' ? bare : '',
    factor,
    credit,
  };
}
