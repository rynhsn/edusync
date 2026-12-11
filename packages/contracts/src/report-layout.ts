import { z } from 'zod';
import { examPaperConfigSchema, mergeDeep } from './exam-paper';

/**
 * Tata letak PDF rapor yang diatur sekolah lewat designer: kertas, kop, urutan dan judul blok, kolom tabel nilai, dan
 * penanda tangan. Dua dokumen memakainya: rapor hasil belajar (`report_setting.report_layout`) dan rapor sementara
 * (`report_setting.interim_template.layout`). Isi rapor tetap dari data; tata letak hanya mengatur tampilan.
 */

export const REPORT_PAPER_SIZES = ['A4', 'F4', 'Letter'] as const;
export const REPORT_SIGNERS = ['parent', 'homeroom', 'principal'] as const;
export type ReportSigner = (typeof REPORT_SIGNERS)[number];

/** Blok rapor hasil belajar, urutan bawaan = urutan PDF sebelum ada designer. */
export const REPORT_BLOCKS = [
  'title',
  'identity',
  'grades',
  'internship',
  'ukk',
  'extracurricular',
  'cocurricular',
  'attendance',
  'homeroomNote',
  'development',
  'guardianResponse',
  'signatures',
] as const;
export type ReportBlockKey = (typeof REPORT_BLOCKS)[number];

/** Blok rapor sementara. */
export const INTERIM_BLOCKS = ['title', 'identity', 'grades', 'signatures'] as const;
export type InterimBlockKey = (typeof INTERIM_BLOCKS)[number];

/** Kolom tabel nilai rapor hasil belajar; Nilai dan Predikat hanya tampil pada rapor berangka. */
export const REPORT_GRADE_COLUMNS = ['no', 'subject', 'grade', 'predicate', 'description'] as const;
export type ReportGradeColumn = (typeof REPORT_GRADE_COLUMNS)[number];

const text = (max: number) => z.string().trim().max(max);
const weight = z.number().int().min(1).max(10).describe('Lebar relatif kolom, 1-10');

/** Kop sama dengan kop lembar ujian, ditambah gaya garis bawah. */
export const reportKopSchema = examPaperConfigSchema.shape.kop.extend({
  line: z.enum(['double', 'single', 'none']),
});
export type ReportKop = z.infer<typeof reportKopSchema>;

const pageShape = {
  paperSize: z.enum(REPORT_PAPER_SIZES),
  marginMm: z.number().int().min(8).max(30),
  fontSizePt: z.number().min(7).max(12),
};

const signersSchema = z
  .array(
    z.object({
      key: z.enum(REPORT_SIGNERS),
      visible: z.boolean(),
      label: text(60).nullable().describe('Judul di atas tanda tangan; null = bawaan'),
    }),
  )
  .length(REPORT_SIGNERS.length)
  .refine((a) => new Set(a.map((x) => x.key)).size === a.length, { message: 'Penanda tangan kembar.' })
  .describe('Urutan penanda tangan dari kiri ke kanan');

function blocksSchema<const K extends readonly [string, ...string[]]>(keys: K) {
  return z
    .array(
      z.object({
        key: z.enum(keys),
        visible: z.boolean(),
        title: text(120).nullable().describe('Judul bagian (blok judul: teks judul dokumen); null = bawaan'),
      }),
    )
    .length(keys.length)
    .refine((a) => new Set(a.map((x) => x.key)).size === a.length, { message: 'Blok kembar.' })
    .describe('Semua blok, berurutan dari atas ke bawah');
}

export const reportLayoutSchema = z.object({
  ...pageShape,
  kop: reportKopSchema,
  blocks: blocksSchema(REPORT_BLOCKS),
  grades: z.object({
    showGroupHeadings: z.boolean(),
    columns: z
      .array(z.object({ key: z.enum(REPORT_GRADE_COLUMNS), visible: z.boolean(), weight }))
      .length(REPORT_GRADE_COLUMNS.length)
      .refine((a) => new Set(a.map((x) => x.key)).size === a.length, { message: 'Kolom kembar.' }),
  }),
  signatures: signersSchema,
});
export type ReportLayout = z.infer<typeof reportLayoutSchema>;

export const interimLayoutSchema = z.object({
  ...pageShape,
  kop: reportKopSchema,
  blocks: blocksSchema(INTERIM_BLOCKS),
  subjectWeight: weight.describe('Lebar relatif kolom mata pelajaran terhadap kolom nilai (masing-masing 2)'),
  signatures: signersSchema,
});
export type InterimLayout = z.infer<typeof interimLayoutSchema>;

const DEFAULT_KOP: ReportKop = {
  enabled: true,
  showLogo: true,
  source: 'identity',
  preLines: [],
  show: { address: true, phone: false, fax: false, email: false, website: false },
  customLines: [],
  line: 'single',
};

const DEFAULT_SIGNERS: ReportLayout['signatures'] = REPORT_SIGNERS.map((key) => ({
  key,
  visible: true,
  label: null,
}));

export const DEFAULT_REPORT_LAYOUT: ReportLayout = {
  paperSize: 'A4',
  marginMm: 14,
  fontSizePt: 9,
  kop: DEFAULT_KOP,
  blocks: REPORT_BLOCKS.map((key) => ({ key, visible: true, title: null })),
  grades: {
    showGroupHeadings: true,
    columns: [
      { key: 'no', visible: true, weight: 1 },
      { key: 'subject', visible: true, weight: 4 },
      { key: 'grade', visible: true, weight: 2 },
      { key: 'predicate', visible: true, weight: 2 },
      { key: 'description', visible: true, weight: 6 },
    ],
  },
  signatures: DEFAULT_SIGNERS,
};

export const DEFAULT_INTERIM_LAYOUT: InterimLayout = {
  paperSize: 'A4',
  marginMm: 14,
  fontSizePt: 9,
  kop: DEFAULT_KOP,
  blocks: INTERIM_BLOCKS.map((key) => ({ key, visible: true, title: null })),
  subjectWeight: 6,
  signatures: [
    { key: 'parent', visible: false, label: null },
    { key: 'principal', visible: false, label: null },
    { key: 'homeroom', visible: true, label: null },
  ],
};

/** Daftar berkunci: urutan tersimpan dipertahankan, kunci asing/kembar dibuang, yang hilang ditambahkan dari bawaan. */
function mergeKeyed<T extends { key: string }>(defaults: T[], stored: unknown): T[] {
  if (!Array.isArray(stored)) return defaults;
  const byKey = new Map(defaults.map((d) => [d.key, d]));
  const out: T[] = [];
  for (const s of stored) {
    const key = (s as { key?: unknown } | null)?.key;
    const base = typeof key === 'string' ? byKey.get(key) : undefined;
    if (!base) continue;
    byKey.delete(key as string);
    out.push(mergeDeep(base, s));
  }
  return [...out, ...byKey.values()];
}

function resolveWith<T extends { blocks: unknown[]; signatures: unknown[] }>(
  schema: z.ZodType<T>,
  defaults: T,
  stored: unknown,
  extra: (merged: T, raw: Record<string, unknown>) => void = () => {},
): T {
  const raw =
    stored && typeof stored === 'object' && !Array.isArray(stored) ? (stored as Record<string, unknown>) : {};
  const merged = mergeDeep(defaults, raw);
  merged.blocks = mergeKeyed(defaults.blocks as { key: string }[], raw.blocks);
  merged.signatures = mergeKeyed(defaults.signatures as { key: string }[], raw.signatures);
  extra(merged, raw);
  const parsed = schema.safeParse(merged);
  return parsed.success ? parsed.data : defaults;
}

/** Tata letak rapor hasil belajar dari jsonb tersimpan (boleh null, sebagian, atau usang); tak valid = bawaan. */
export function resolveReportLayout(stored: unknown): ReportLayout {
  return resolveWith(reportLayoutSchema, DEFAULT_REPORT_LAYOUT, stored, (m, raw) => {
    const cols = (raw.grades as { columns?: unknown } | undefined)?.columns;
    m.grades.columns = mergeKeyed(DEFAULT_REPORT_LAYOUT.grades.columns, cols);
  });
}

/**
 * Tata letak rapor sementara. `legacySignatures` = bentuk lama templat (`{homeroom, principal, parent}` boolean) yang
 * dipakai bila tata letak belum pernah disimpan.
 */
export function resolveInterimLayout(
  stored: unknown,
  legacySignatures?: Partial<Record<ReportSigner, boolean>>,
): InterimLayout {
  const base: InterimLayout = legacySignatures
    ? {
        ...DEFAULT_INTERIM_LAYOUT,
        signatures: DEFAULT_INTERIM_LAYOUT.signatures.map((s) => ({
          ...s,
          visible: !!legacySignatures[s.key],
        })),
      }
    : DEFAULT_INTERIM_LAYOUT;
  return resolveWith(interimLayoutSchema, base, stored);
}

/** Ukuran kertas dalam pt (1 mm = 72/25.4 pt) untuk react-pdf. */
export const PAPER_PT: Record<(typeof REPORT_PAPER_SIZES)[number], [number, number]> = {
  A4: [595.28, 841.89],
  F4: [609.45, 935.43],
  Letter: [612, 792],
};
