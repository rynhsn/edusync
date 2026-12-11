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

/** Baris identitas murid, urutan bawaan = urutan PDF sebelum ada designer. */
export const REPORT_IDENTITY_FIELDS = ['name', 'nisNisn', 'className', 'semester', 'academicYear'] as const;
export const INTERIM_IDENTITY_FIELDS = [
  'school',
  'address',
  'name',
  'nisNisn',
  'className',
  'semester',
  'academicYear',
] as const;
export type IdentityField = (typeof INTERIM_IDENTITY_FIELDS)[number];

/** Huruf bawaan PDF (tanpa berkas huruf tambahan). */
export const REPORT_FONTS = ['Helvetica', 'Times-Roman', 'Courier'] as const;

const text = (max: number) => z.string().trim().max(max);
const weight = z.number().int().min(1).max(10).describe('Lebar relatif kolom, 1-10');

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Warna harus #RRGGBB.');

/** Kop sama dengan kop lembar ujian, ditambah gaya garis bawah, posisi logo, logo kedua, dan huruf kapital. */
export const reportKopSchema = examPaperConfigSchema.shape.kop.extend({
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
  uppercase: z.boolean().describe('Nama sekolah dan baris kop ditulis kapital'),
});
export type ReportKop = z.infer<typeof reportKopSchema>;

const pageShape = {
  paperSize: z.enum(REPORT_PAPER_SIZES),
  marginMm: z.number().int().min(8).max(30),
  fontSizePt: z.number().min(7).max(12),
  fontFamily: z.enum(REPORT_FONTS),
  uppercaseTitles: z.boolean().describe('Judul dokumen dan judul bagian ditulis kapital'),
  tableHeaderBg: hex.describe('Warna latar baris judul tabel'),
  tableHeaderText: hex.describe('Warna teks baris judul tabel'),
  customTables: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9]{1,12}$/),
        columns: z
          .array(z.object({ heading: text(60), weight }))
          .min(1)
          .max(6),
        rows: z.array(z.array(text(300)).max(6)).max(30),
      }),
    )
    .max(5)
    .refine((a) => new Set(a.map((x) => x.id)).size === a.length, { message: 'Tabel kembar.' })
    .describe(
      'Tabel isian tetap buatan sekolah (sama untuk semua murid); judulnya di daftar blok `custom:<id>`',
    ),
};

function identitySchema<const K extends readonly [string, ...string[]]>(keys: K) {
  return z.object({
    columns: z.union([z.literal(1), z.literal(2)]),
    fields: z
      .array(z.object({ key: z.enum(keys), visible: z.boolean(), label: text(40).nullable() }))
      .length(keys.length)
      .refine((a) => new Set(a.map((x) => x.key)).size === a.length, { message: 'Baris identitas kembar.' }),
  });
}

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
        key: z
          .string()
          .refine((k) => (keys as readonly string[]).includes(k) || /^custom:[a-z0-9]{1,12}$/.test(k), {
            message: 'Blok tidak dikenal.',
          })
          .describe(`Salah satu dari ${keys.join(', ')}, atau custom:<id> untuk tabel buatan`),
        visible: z.boolean(),
        title: text(120).nullable().describe('Judul bagian (blok judul: teks judul dokumen); null = bawaan'),
      }),
    )
    .max(keys.length + 5)
    .refine((a) => new Set(a.map((x) => x.key)).size === a.length, { message: 'Blok kembar.' })
    .refine((a) => keys.every((k) => a.some((x) => x.key === k)), { message: 'Ada blok yang hilang.' })
    .describe('Semua blok (bawaan dan `custom:<id>`), berurutan dari atas ke bawah');
}

/** Setiap tabel buatan punya tepat satu blok `custom:<id>` dan sebaliknya. */
const customBlocksMatch = (l: { blocks: { key: string }[]; customTables: { id: string }[] }) => {
  const custom = l.blocks.filter((b) => b.key.startsWith('custom:')).map((b) => b.key.slice(7));
  return custom.length === l.customTables.length && l.customTables.every((t) => custom.includes(t.id));
};
const customMessage = { message: 'Blok tabel buatan tidak cocok dengan daftar tabel.' };

export const reportLayoutSchema = z
  .object({
    ...pageShape,
    kop: reportKopSchema,
    blocks: blocksSchema(REPORT_BLOCKS),
    identity: identitySchema(REPORT_IDENTITY_FIELDS),
    grades: z.object({
      showGroupHeadings: z.boolean(),
      columns: z
        .array(z.object({ key: z.enum(REPORT_GRADE_COLUMNS), visible: z.boolean(), weight }))
        .length(REPORT_GRADE_COLUMNS.length)
        .refine((a) => new Set(a.map((x) => x.key)).size === a.length, { message: 'Kolom kembar.' }),
    }),
    signatures: signersSchema,
  })
  .refine(customBlocksMatch, customMessage);
export type ReportLayout = z.infer<typeof reportLayoutSchema>;

export const interimLayoutSchema = z
  .object({
    ...pageShape,
    kop: reportKopSchema,
    blocks: blocksSchema(INTERIM_BLOCKS),
    identity: identitySchema(INTERIM_IDENTITY_FIELDS),
    subjectWeight: weight.describe(
      'Lebar relatif kolom mata pelajaran terhadap kolom nilai (masing-masing 2)',
    ),
    signatures: signersSchema,
  })
  .refine(customBlocksMatch, customMessage);
export type InterimLayout = z.infer<typeof interimLayoutSchema>;

const DEFAULT_KOP: ReportKop = {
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
};

const DEFAULT_STYLE = {
  fontFamily: 'Helvetica',
  uppercaseTitles: false,
  tableHeaderBg: '#E5E5E5',
  tableHeaderText: '#111111',
  customTables: [],
} as const;

const fields = <K extends string>(keys: readonly K[]) =>
  keys.map((key) => ({ key, visible: true, label: null as string | null }));

const DEFAULT_SIGNERS: ReportLayout['signatures'] = REPORT_SIGNERS.map((key) => ({
  key,
  visible: true,
  label: null,
}));

export const DEFAULT_REPORT_LAYOUT: ReportLayout = {
  paperSize: 'A4',
  marginMm: 14,
  fontSizePt: 9,
  ...DEFAULT_STYLE,
  customTables: [],
  kop: DEFAULT_KOP,
  blocks: REPORT_BLOCKS.map((key) => ({ key, visible: true, title: null })),
  identity: { columns: 2, fields: fields(REPORT_IDENTITY_FIELDS) },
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
  ...DEFAULT_STYLE,
  customTables: [],
  kop: DEFAULT_KOP,
  blocks: INTERIM_BLOCKS.map((key) => ({ key, visible: true, title: null })),
  identity: { columns: 1, fields: fields(INTERIM_IDENTITY_FIELDS) },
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

/** Tabel buatan diperlakukan sebagai blok bawaan tambahan: urutan tersimpan dipakai, tabel tanpa blok ditambahkan. */
function mergeBlocks<T extends { key: string }>(defaults: T[], stored: unknown, tableIds: string[]): T[] {
  const custom = tableIds.map((id) => ({ key: `custom:${id}`, visible: true, title: null }) as unknown as T);
  return mergeKeyed([...defaults, ...custom], stored);
}

function resolveWith<
  T extends {
    blocks: unknown[];
    signatures: unknown[];
    identity: { fields: unknown[] };
    customTables: { id: string }[];
  },
>(
  schema: z.ZodType<T>,
  defaults: T,
  stored: unknown,
  extra: (merged: T, raw: Record<string, unknown>) => void = () => {},
): T {
  const raw =
    stored && typeof stored === 'object' && !Array.isArray(stored) ? (stored as Record<string, unknown>) : {};
  const merged = mergeDeep(defaults, raw);
  merged.customTables = Array.isArray(raw.customTables) ? (raw.customTables as T['customTables']) : [];
  merged.blocks = mergeBlocks(
    defaults.blocks as { key: string }[],
    raw.blocks,
    merged.customTables.map((t) => t.id),
  );
  merged.identity.fields = mergeKeyed(
    defaults.identity.fields as { key: string }[],
    (raw.identity as { fields?: unknown } | undefined)?.fields,
  );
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
