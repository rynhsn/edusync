import { z } from 'zod';

/**
 * Kop sekolah: diatur sekali di Pengaturan sekolah (tab Kop) dan dipakai rapor, rapor sementara, lembar ujian, surat,
 * kwitansi, dan SKL. Dokumen yang punya pengaturan kop sendiri memilih `useSchool` (pakai kop sekolah) atau kop buatannya.
 * Isi nama, alamat, kontak, dan logo sekolah diambil dari identitas sekolah saat dicetak.
 */

const text = (max: number) => z.string().trim().max(max);

export const schoolKopSchema = z.object({
  enabled: z.boolean(),
  showLogo: z.boolean(),
  /** `identity` = nama, alamat, dan kontak dari identitas sekolah; `custom` = baris buatan sendiri. */
  source: z.enum(['identity', 'custom']),
  /** Baris di atas nama sekolah (mis. nama yayasan atau instansi), dipakai pada kedua sumber. */
  preLines: z.array(text(120)).max(3),
  show: z.object({
    address: z.boolean(),
    phone: z.boolean(),
    fax: z.boolean(),
    email: z.boolean(),
    website: z.boolean(),
  }),
  customLines: z
    .array(z.object({ text: text(160), bold: z.boolean(), sizePt: z.number().min(8).max(20) }))
    .max(6),
  line: z.enum(['double', 'single', 'none']),
  logoPosition: z
    .enum(['left', 'right', 'top'])
    .describe('Logo sekolah di kiri, kanan, atau di atas teks kop'),
  secondLogo: z
    .string()
    .max(400_000)
    .regex(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/, 'Logo harus PNG atau JPEG.')
    .nullable()
    .describe(
      'Logo kedua (mis. logo yayasan/dinas) sebagai data URL PNG/JPEG, di sisi seberang logo sekolah',
    ),
  uppercase: z.boolean().describe('Nama sekolah dan semua baris kop ditulis kapital'),
  uppercaseName: z
    .boolean()
    .optional()
    .describe('Hanya nama sekolah ditulis kapital; alamat dan kontak tetap (tidak ada = false)'),
});
export type SchoolKop = z.infer<typeof schoolKopSchema>;

/** Kop pada pengaturan dokumen: `useSchool` = pakai kop sekolah (hanya `enabled` dari dokumen yang berlaku). */
export const documentKopSchema = schoolKopSchema.extend({
  useSchool: z.boolean().describe('true = pakai kop sekolah; false = kop buatan dokumen ini'),
});
export type DocumentKop = z.infer<typeof documentKopSchema>;

export const DEFAULT_SCHOOL_KOP: SchoolKop = {
  enabled: true,
  showLogo: true,
  source: 'identity',
  preLines: [],
  show: { address: true, phone: false, fax: false, email: false, website: false },
  customLines: [],
  line: 'single',
  logoPosition: 'left',
  secondLogo: null,
  uppercase: false,
  uppercaseName: false,
};

export const DEFAULT_DOCUMENT_KOP: DocumentKop = { ...DEFAULT_SCHOOL_KOP, useSchool: true };

/** Gabung dalam: objek digabung per kunci (kunci asing dibuang), nilai lain (termasuk larik) diganti utuh. */
export function mergeDeep<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over as T;
  if (typeof over !== 'object' || Array.isArray(over)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    if (k in out) out[k] = mergeDeep(out[k], v);
  }
  return out as T;
}

/** Kop sekolah tersimpan (boleh null/usang); tak valid = bawaan. */
export function resolveSchoolKop(stored: unknown): SchoolKop {
  const parsed = schoolKopSchema.safeParse(mergeDeep(DEFAULT_SCHOOL_KOP, stored));
  return parsed.success ? parsed.data : DEFAULT_SCHOOL_KOP;
}

/**
 * `useSchool` untuk kop dokumen tersimpan: kop yang disimpan sebelum ada kop sekolah tidak punya kunci ini dan tetap
 * memakai isinya sendiri; dokumen yang belum pernah mengatur kop ikut kop sekolah.
 */
export function storedUseSchool(storedKop: unknown): boolean {
  if (!storedKop || typeof storedKop !== 'object') return true;
  const v = (storedKop as { useSchool?: unknown }).useSchool;
  return typeof v === 'boolean' ? v : false;
}

/** Kop yang benar-benar dicetak dokumen. */
export function effectiveKop(doc: DocumentKop, school: SchoolKop): DocumentKop {
  return doc.useSchool ? { ...school, enabled: doc.enabled, useSchool: true } : doc;
}
