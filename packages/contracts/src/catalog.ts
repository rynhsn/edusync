import { z } from 'zod';
import { educationProfileKeySchema } from './education-profile';

/**
 * Katalog harga awal. Angka di sini hanya contoh; katalog aslinya disimpan di database
 * (tabel catalog_item) sehingga harga bisa diubah tanpa deploy. Fungsi harga di bawah membaca
 * katalog dari mana pun asalnya, jadi API dan web selalu menghitung dengan aturan yang sama.
 */
export const BILLING_PERIODS = ['monthly', 'yearly'] as const;
export type BillingPeriod = (typeof BILLING_PERIODS)[number];

/** Bawaan: bayar tahunan = 10 bulan (hemat 2 bulan). Nilai berlaku ada di pengaturan platform 'billing'. */
export const YEARLY_MONTHS = 10;

/**
 * Modul inti: selalu aktif untuk setiap sekolah dan tidak dijual terpisah (sudah termasuk di harga "Modul inti").
 * Absensi per jam butuh sel jadwal, dan portal/situs mengandalkan pengumuman. Semua pengecekan entitlement
 * memperlakukan kunci ini sebagai aktif; pakai isCoreModule() alih-alih membandingkan kunci sendiri.
 */
export const CORE_MODULES = ['schedule', 'announcements'] as const;
export const isCoreModule = (key: string) => (CORE_MODULES as readonly string[]).includes(key);

export interface CatalogItem {
  kind: 'base' | 'module' | 'tier';
  key: string;
  name: string;
  /** Rupiah per bulan per unit. Untuk kind=tier tidak dipakai (harga memakai priceFactor). */
  priceMonthly: number;
  sort: number;
  /** Kunci modul yang menjadi syarat (hanya kind=module). Tidak ada = pakai bawaan MODULE_REQUIRES. */
  requires?: readonly string[];
  /** Batas siswa aktif (hanya kind=tier); null/tidak ada = tanpa batas. */
  maxStudents?: number | null;
  /** Pengali harga bulanan seluruh unit (hanya kind=tier); tidak ada = 1. */
  priceFactor?: number;
}

/** Paket (bundle): harga tetap pengganti modul inti + modul isinya. priceMonthly null = pilihan cepat tanpa diskon. */
export interface BundlePreset {
  key: string;
  name: string;
  modules: readonly string[];
  priceMonthly: number | null;
}

export const DEFAULT_CATALOG: readonly CatalogItem[] = [
  { kind: 'base', key: 'core', name: 'Modul inti', priceMonthly: 150_000, sort: 0 },
  {
    kind: 'tier',
    key: 't300',
    name: 'Sampai 300 murid',
    priceMonthly: 0,
    sort: 1,
    maxStudents: 300,
    priceFactor: 1,
  },
  {
    kind: 'tier',
    key: 't800',
    name: '301 sampai 800 murid',
    priceMonthly: 0,
    sort: 2,
    maxStudents: 800,
    priceFactor: 1.6,
  },
  {
    kind: 'tier',
    key: 't1500',
    name: '801 sampai 1.500 murid',
    priceMonthly: 0,
    sort: 3,
    maxStudents: 1500,
    priceFactor: 2.5,
  },
  { kind: 'module', key: 'attendance', name: 'Absensi', priceMonthly: 100_000, sort: 10 },
  { kind: 'module', key: 'grades', name: 'Nilai dan rapor', priceMonthly: 100_000, sort: 11 },
  { kind: 'module', key: 'admissions', name: 'SPMB', priceMonthly: 75_000, sort: 14 },
  { kind: 'module', key: 'website', name: 'Situs sekolah', priceMonthly: 50_000, sort: 15 },
  { kind: 'module', key: 'administration', name: 'Administrasi', priceMonthly: 50_000, sort: 16 },
  { kind: 'module', key: 'tahfidz', name: 'Tahfidz dan ibadah', priceMonthly: 50_000, sort: 18 },
  {
    kind: 'module',
    key: 'internship',
    name: 'PKL dan prakerin',
    priceMonthly: 75_000,
    sort: 19,
    requires: ['administration'],
  },
  {
    kind: 'module',
    key: 'parent_portal',
    name: 'Portal wali dan murid',
    priceMonthly: 50_000,
    sort: 20,
    requires: ['attendance'],
  },
  { kind: 'module', key: 'extracurricular', name: 'Ekstrakurikuler', priceMonthly: 40_000, sort: 22 },
  { kind: 'module', key: 'finance', name: 'Keuangan sekolah', priceMonthly: 100_000, sort: 23 },
  { kind: 'module', key: 'messaging', name: 'Notifikasi WhatsApp', priceMonthly: 50_000, sort: 24 },
  {
    kind: 'module',
    key: 'exams',
    name: 'Ujian dan bank soal',
    priceMonthly: 75_000,
    sort: 25,
    requires: ['grades'],
  },
];

/** Paket bawaan (harga paket menggantikan modul inti + isinya; tingkat murid tetap menjadi pengali). */
export const DEFAULT_PRESETS: readonly (BundlePreset & { description: string; sort: number })[] = [
  {
    key: 'dasar',
    name: 'Dasar',
    description: 'Absensi, portal wali, dan notifikasi WhatsApp.',
    modules: ['attendance', 'parent_portal', 'messaging'],
    priceMonthly: 249_000,
    sort: 1,
  },
  {
    key: 'akademik',
    name: 'Akademik',
    description: 'Absensi, portal wali, notifikasi WhatsApp, nilai dan rapor, serta ujian.',
    modules: ['attendance', 'parent_portal', 'messaging', 'grades', 'exams'],
    priceMonthly: 399_000,
    sort: 2,
  },
  {
    key: 'lengkap',
    name: 'Lengkap',
    description:
      'Semua modul. PKL dan prakerin hanya bermakna untuk SMK; harga paket sama untuk semua sekolah.',
    modules: DEFAULT_CATALOG.filter((c) => c.kind === 'module').map((c) => c.key),
    priceMonthly: 699_000,
    sort: 3,
  },
];

/**
 * Bawaan ketergantungan modul bila katalog tidak memuat datanya. Sumber utamanya kolom catalog_item.requires
 * yang diatur staf di konsol platform; memilih modul yang bergantung otomatis menambah syaratnya.
 */
export const MODULE_REQUIRES: Readonly<Record<string, readonly string[]>> = {
  parent_portal: ['attendance'],
  internship: ['administration'],
  exams: ['grades'],
};

/** Syarat satu modul: dari katalog bila modul itu ada di sana (termasuk daftar kosong), kalau tidak dari bawaan. */
export function requirementsOf(catalog: readonly CatalogItem[] | undefined, key: string): readonly string[] {
  const item = catalog?.find((c) => c.kind === 'module' && c.key === key);
  return item?.requires ?? MODULE_REQUIRES[key] ?? [];
}

/** Peta syarat modul untuk ditampilkan ke klien (hanya modul yang punya syarat). */
export function requirementMap(catalog: readonly CatalogItem[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const item of catalog) {
    if (item.kind !== 'module') continue;
    const needs = [...requirementsOf(catalog, item.key)];
    if (needs.length > 0) out[item.key] = needs;
  }
  return out;
}

/** Tambahkan syarat modul (berantai) ke pilihan. Memakai katalog bila diberikan, kalau tidak bawaan. */
export function withRequirements(modules: readonly string[], catalog?: readonly CatalogItem[]): string[] {
  const all = new Set(modules);
  const queue = [...modules];
  while (queue.length > 0) {
    const m = queue.pop() as string;
    for (const needed of requirementsOf(catalog, m)) {
      if (!all.has(needed)) {
        all.add(needed);
        queue.push(needed);
      }
    }
  }
  return [...all];
}

/** Batas siswa sebuah tingkat menurut katalog; null = tanpa batas atau tingkat tidak dikenal. */
export function tierLimit(catalog: readonly CatalogItem[], tier: string): number | null {
  return catalog.find((c) => c.kind === 'tier' && c.key === tier)?.maxStudents ?? null;
}

export interface QuoteOptions {
  /** Pengali bayar tahunan (bulan). Bawaan YEARLY_MONTHS. */
  yearlyMonths?: number;
  /** Paket yang dikenal; dibutuhkan bila ada unit yang memilih `preset`. */
  presets?: readonly BundlePreset[];
  /** Perpanjangan: paket yang hilang atau tak lagi cocok diabaikan (harga per modul) alih-alih ditolak. */
  lenientPreset?: boolean;
}

export interface UnitSelection {
  modules: readonly string[];
  tier: string;
  /** Kunci paket (opsional). Semua modul paket harus ada di `modules`. */
  preset?: string | null | undefined;
}

export interface QuoteLine {
  key: string;
  name: string;
  /** Per periode tagihan, sudah dikali jumlah bulan. */
  amount: number;
}

export interface Quote {
  period: BillingPeriod;
  months: number;
  lines: QuoteLine[];
  total: number;
}

export class QuoteError extends Error {}

/**
 * Hemat paket per bulan (sebelum pengali tingkat): modul inti + semua modul isi paket beserta syaratnya dengan harga
 * satuan, dikurangi harga paket. 0 bila paket tanpa harga atau tidak lebih murah.
 */
export function bundleSavings(catalog: readonly CatalogItem[], preset: BundlePreset): number {
  if (preset.priceMonthly === null) return 0;
  const core = catalog.find((c) => c.kind === 'base' && c.key === 'core')?.priceMonthly ?? 0;
  const modules = [...new Set(withRequirements(preset.modules, catalog))].filter((m) => !isCoreModule(m));
  const separate = modules.reduce(
    (sum, m) => sum + (catalog.find((c) => c.kind === 'module' && c.key === m)?.priceMonthly ?? 0),
    core,
  );
  return Math.max(0, separate - preset.priceMonthly);
}

/** Faktor tampil gaya Indonesia: 1.6 menjadi "1,6". */
export const formatFactor = (f: number) => String(f).replace('.', ',');

/**
 * Hitung harga satu unit: (modul inti atau harga paket, ditambah modul di luar paket) x pengali tingkat murid.
 * Modul inti (CORE_MODULES) tidak ditagih terpisah. Pengali menjadi satu baris sendiri supaya tagihan mudah dibaca;
 * total tetap bilangan bulat rupiah. Menolak modul, tingkat, atau paket yang tidak ada di katalog.
 */
export function quoteUnit(
  catalog: readonly CatalogItem[],
  selection: UnitSelection,
  period: BillingPeriod,
  label?: string,
  options: QuoteOptions = {},
): Quote {
  const months = period === 'yearly' ? (options.yearlyMonths ?? YEARLY_MONTHS) : 1;
  const find = (kind: CatalogItem['kind'], key: string) => {
    const item = catalog.find((c) => c.kind === kind && c.key === key);
    if (!item) throw new QuoteError(`${kind} tidak dikenal: ${key}`);
    return item;
  };
  const prefix = label ? `${label}: ` : '';
  const base = find('base', 'core');
  const tier = find('tier', selection.tier);
  const modules = [...new Set(withRequirements(selection.modules, catalog))].filter((m) => !isCoreModule(m));

  let bundle: BundlePreset | undefined;
  if (selection.preset) {
    const found = options.presets?.find((p) => p.key === selection.preset);
    const covers = found?.modules.every((m) => isCoreModule(m) || modules.includes(m)) ?? false;
    if (found && covers && found.priceMonthly !== null) bundle = found;
    else if (!options.lenientPreset) {
      if (!found) throw new QuoteError(`paket tidak dikenal: ${selection.preset}`);
      if (!covers) throw new QuoteError(`paket ${found.name} memuat modul yang tidak dipilih`);
    }
  }

  const lines: QuoteLine[] = bundle
    ? [
        {
          key: `${prefix}preset:${bundle.key}`,
          name: `${prefix}Paket ${bundle.name}`,
          amount: bundle.priceMonthly ?? 0,
        },
      ]
    : [{ key: `${prefix}core`, name: `${prefix}${base.name}`, amount: base.priceMonthly }];
  for (const key of modules.sort()) {
    if (bundle?.modules.includes(key)) continue;
    const m = find('module', key);
    lines.push({ key: `${prefix}${m.key}`, name: `${prefix}${m.name}`, amount: m.priceMonthly });
  }
  const factor = tier.priceFactor ?? 1;
  const subtotal = lines.reduce((sum, l) => sum + l.amount, 0);
  if (factor !== 1) {
    lines.push({
      key: `${prefix}${tier.key}`,
      name: `${prefix}Pengali ${tier.name} ×${formatFactor(factor)}`,
      amount: Math.round(subtotal * factor) - subtotal,
    });
  }
  const priced = lines.map((l) => ({ ...l, amount: l.amount * months }));
  return { period, months, lines: priced, total: priced.reduce((sum, l) => sum + l.amount, 0) };
}

/** Harga beberapa unit dalam satu invoice. */
export function quoteUnits(
  catalog: readonly CatalogItem[],
  units: readonly (UnitSelection & { name: string })[],
  period: BillingPeriod,
  options: QuoteOptions = {},
): Quote {
  const quotes = units.map((u) =>
    quoteUnit(catalog, u, period, units.length > 1 ? u.name : undefined, options),
  );
  const lines = quotes.flatMap((q) => q.lines);
  return {
    period,
    months: period === 'yearly' ? (options.yearlyMonths ?? YEARLY_MONTHS) : 1,
    lines,
    total: lines.reduce((sum, l) => sum + l.amount, 0),
  };
}

/* ---------- Subdomain sekolah ---------- */

export const RESERVED_SLUGS = new Set([
  'www',
  'api',
  'app',
  'admin',
  'platform',
  'docs',
  'status',
  'mail',
  'smtp',
  'ftp',
  'cdn',
  'static',
  'assets',
  'login',
  'register',
  'support',
  'help',
  'billing',
  'pay',
  'blog',
  'edusync',
]);

export const slugSchema = z
  .string()
  .min(3)
  .max(40)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Hanya huruf kecil, angka, dan tanda hubung di tengah.')
  .refine((s) => !RESERVED_SLUGS.has(s), 'Nama ini dicadangkan.');

/** Turunkan saran subdomain dari nama sekolah. */
export function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
}

/* ---------- Pendaftaran ---------- */

export const registrationInput = z.object({
  foundationName: z.string().trim().min(3).max(120),
  period: z.enum(BILLING_PERIODS),
  units: z
    .array(
      z.object({
        name: z.string().trim().min(3).max(120),
        slug: slugSchema,
        npsn: z
          .string()
          .max(40)
          .describe(
            'NPSN 8 angka (wajib). Spasi, titik, dan strip dibuang; format salah ditolak 400 invalid_npsn, ' +
              'NPSN ganda dalam satu pendaftaran 400 npsn_duplicate, sudah terdaftar 409 npsn_taken.',
          ),
        educationProfile: educationProfileKeySchema,
        modules: z.array(z.string().min(1)).max(40),
        tier: z.string().min(1),
        preset: z
          .string()
          .max(40)
          .nullish()
          .describe(
            'Kunci paket (opsional); semua modul paket harus ikut dipilih. Harga paket menggantikan modul inti + isinya.',
          ),
      }),
    )
    .min(1)
    .max(10),
  couponCode: z
    .string()
    .trim()
    .max(40)
    .optional()
    .describe('Kode kupon (opsional, tidak peduli huruf besar/kecil). Galat: invalid_coupon.'),
});

export type RegistrationInput = z.infer<typeof registrationInput>;
