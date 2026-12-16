import { randomUUID } from 'node:crypto';
import {
  ASSESSMENT_PURPOSES,
  ASSESSMENT_TECHNIQUES,
  CALCULATION_MODES,
  COMPONENT_CATEGORIES,
  type ComponentCategory,
  countedWeightSum,
  FREEZE_ORIGINS,
  normalizeComponentInput,
  OBJECTIVE_AGGREGATIONS,
  OBJECTIVE_STATUS_SCOPES,
  PREDICATE_SOURCES,
  REMEDIAL_POLICIES,
  SUMMATIVE_SCOPES,
  summarizeObjective,
  validateAssessmentTags,
  validateTwinClassIds,
} from '@edusync/contracts';
import {
  and,
  asc,
  assessment,
  assessmentObjective,
  classRoom,
  count,
  desc,
  enrollment,
  eq,
  gradeComponent,
  gradingSetting,
  inArray,
  isNull,
  ne,
  reportCard,
  score,
  scoreRemedialAttempt,
  semester,
  sql,
  student,
  studentObjectiveAchievement,
  subject,
  type Tx,
  teacher,
  teachingAssignment,
  teachingAssignmentCoTeacher,
  withTenant,
} from '@edusync/db';
import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { historicalRosterOf, rosterOf } from '../attendance-lib';
import {
  canInputPair,
  canReadPair,
  isWide,
  myAssignments,
  myTeacherId,
  notAllowed,
  requirePairRefs,
  teaches,
} from '../grading-access-lib';
import {
  activeSemesterConfig,
  assertComponentInSemester,
  assertLiveGradingConfigEditable,
  effectiveComponent,
  finalSubjectRows,
  kkmResolverForClass,
  loadGradingConfig,
  lockGradingConfig,
  predicateContextFor,
  remedialContextFor,
  semesterGradingStatus,
  syncActiveSemesterFreeze,
  syncSemesterGradingConfig,
} from '../grading-config-lib';
import { computeGrades, loadComponents, loadSettings, round2 } from '../grading-lib';
import { errorSchema, HttpError } from '../http-error';
import { requireModule, requirePermission, type TenantContext } from '../identity/guards';
import {
  assertObjectivesForSubject,
  computeObjectiveAchievement,
  linkedObjectiveIds,
  objectivesOfAssessments,
  replaceAssessmentObjectives,
} from '../objective-achievement-lib';
import { applyReportGroups, loadReportGroups } from '../report-group-lib';
import { assertClassReportNotFinal, assertStudentsReportNotFinal } from '../report-lock-lib';
import {
  assertStudentsTakeSubject,
  pairKey,
  subjectRosterOf,
  takersForPairs,
  takersOf,
} from '../subject-roster-lib';
import { audit, conflictAs409, guarded, idParams, ok, remedialMarkSchema, schoolHeader } from './helpers';

const tag = ['Grading'];
const MODULE = 'grades';

const readGate = [requirePermission('grade:read'), requireModule(MODULE)];
const inputGate = [requirePermission('grade:input'), requireModule(MODULE)];
const configureGate = [requirePermission('grade:configure'), requireModule(MODULE)];

const DEFAULT_COMPONENTS = [
  { name: 'Tugas', weight: 20 },
  { name: 'Ulangan Harian', weight: 30 },
  { name: 'UTS', weight: 20 },
  { name: 'UAS', weight: 30 },
] as const;

const invalidRef = (message: string) => new HttpError(400, 'invalid_reference', message);
const notFound = (what: string) => new HttpError(404, 'not_found', `${what} tidak ditemukan.`);

const calculationModeSchema = z
  .enum(CALCULATION_MODES)
  .describe(
    'Mode nilai akhir. `weighted_average` (bawaan): rata-rata tertimbang komponen yang punya skor, bobot dinormalisasi atas komponen itu ' +
      '(jumlah bobot bebas). `percentage`: jumlah (rata-rata komponen x bobot%) / 100 tanpa renormalisasi, komponen tanpa skor menyumbang 0, ' +
      'hasil dibatasi 0..100; WAJIB jumlah bobot komponen tepat 100 (400 `weights_sum_invalid` saat memilih mode ini). ' +
      '`simple_average`: rata-rata tanpa bobot dari rata-rata komponen yang punya skor; bobot diabaikan.',
  );

const settingsSchema = z.object({
  kkm: z
    .number()
    .int()
    .describe('Kriteria ketuntasan minimal; nilai akhir di bawahnya ditandai belum tuntas'),
  predicateA: z.number().int().describe('Nilai minimal predikat A'),
  predicateB: z.number().int().describe('Nilai minimal predikat B'),
  predicateC: z.number().int().describe('Nilai minimal predikat C; di bawahnya predikat D'),
  calculationMode: calculationModeSchema.optional(),
});

const reportSource = z
  .literal('report')
  .optional()
  .describe(
    'Hanya ada (bernilai `report`) bila angka ini diambil dari snapshot rapor final (nilai akhir, predikat, KKM, `belowKkm` ' +
      'persis seperti yang terbit), bukan dihitung ulang; dihilangkan pada jalur hidup.',
  );

const activeSemesterConfigSchema = z
  .object({
    semesterId: z.uuid(),
    frozen: z.literal(true),
    origin: z.enum(FREEZE_ORIGINS),
    frozenAt: z.iso.datetime(),
    matchesLive: z
      .boolean()
      .describe(
        'Salinan beku sama isinya dengan konfigurasi hidup; false = perubahan berikutnya akan menimpa salinan',
      ),
    hasFinal: z
      .boolean()
      .describe('Semester aktif punya rapor final (perubahan konfigurasi ditolak 409 `report_final`)'),
  })
  .describe('Status konfigurasi beku semester aktif');

const objectiveAggregationSchema = z
  .enum(OBJECTIVE_AGGREGATIONS)
  .describe(
    'Aturan agregasi ketercapaian TP dari beberapa penilaian sumatif: `mean` (bawaan, rata-rata persen), `latest` ' +
      '(penilaian terbaru menurut tanggal), `max` (persen tertinggi).',
  );

const remedialPolicySchema = z
  .enum(REMEDIAL_POLICIES)
  .describe(
    'Kebijakan nilai remedial: `record_only` (bawaan; remedial hanya dicatat, nilai akhir dari skor asli), `replace_latest` ' +
      '(percobaan terakhir yang berisi nilai), `max` (tertinggi dari skor asli dan percobaan), `cap_at_criteria` (seperti `max`, ' +
      'remedial paling tinggi menaikkan ke KKM efektif mapel; skor asli di atas KKM tidak diturunkan), `mean_with_original` ' +
      '(rata-rata skor asli dan percobaan terakhir). Skor asli di buku nilai tidak pernah ditimpa.',
  );

const predicateSourceSchema = z
  .enum(PREDICATE_SOURCES)
  .describe(
    'Sumber batas predikat: `school` (bawaan; batas A/B/C sekolah untuk semua mapel) atau `criteria` (batas predikat KKTP ' +
      'yang menentukan KKM mapel itu bila KKTP mengisinya; selain itu batas sekolah). Mapel gabungan rapor memakai batas sekolah.',
  );

const eraporFullScoreSchema = z
  .number()
  .int()
  .min(1)
  .max(100)
  .describe(
    'Ambang nilai penuh aturan impor e-Rapor: nilai rapor di bawahnya wajib punya minimal satu TP belum tercapai (R), nilai ' +
      'pada/di atasnya tidak boleh punya R. Hanya untuk tanda di layar Ketercapaian TP; tidak ikut salinan beku semester.',
  );

const settingsReadSchema = settingsSchema.extend({
  eraporFullScore: eraporFullScoreSchema
    .optional()
    .describe('Ambang nilai penuh e-Rapor. Ada hanya bila bukan bawaan (100); dihilangkan = 100.'),
  predicateSource: predicateSourceSchema
    .optional()
    .describe('Sumber batas predikat. Ada hanya bila bukan bawaan (`criteria`); dihilangkan = `school`.'),
  remedialPolicy: remedialPolicySchema
    .optional()
    .describe(
      'Kebijakan nilai remedial. Ada hanya bila bukan bawaan (bukan `record_only`); dihilangkan = `record_only`.',
    ),
  objectiveAggregation: objectiveAggregationSchema
    .optional()
    .describe(
      'Aturan agregasi ketercapaian TP. Ada hanya bila bukan bawaan (`latest` atau `max`); dihilangkan = `mean`.',
    ),
  activeSemesterConfig: activeSemesterConfigSchema
    .optional()
    .describe('Hanya ada bila semester aktif punya salinan beku konfigurasi nilai; dihilangkan selain itu'),
});

const formativeMark = z
  .literal('formative')
  .optional()
  .describe(
    'Ada (`formative`) hanya pada komponen formatif; dihilangkan = sumatif. Formatif TIDAK masuk nilai akhir.',
  );
const notInFinalMark = z
  .literal(false)
  .optional()
  .describe(
    'Ada (false) hanya pada komponen yang tidak ikut nilai akhir (formatif, atau sumatif yang dikeluarkan); dihilangkan = ikut.',
  );

/** Penanda kategori yang hanya ada bila bukan bawaan, supaya respons sekolah tanpa formatif tidak berubah. */
const categoryMarks = (c: { category: ComponentCategory; includeInFinal: boolean }) => ({
  ...(c.category !== 'summative' ? { category: c.category } : {}),
  ...(c.includeInFinal === false ? { includeInFinal: false as const } : {}),
});

const categoryDescription =
  'Kategori komponen: `summative` (bawaan, ikut nilai akhir) atau `formative` (umpan balik; TIDAK pernah masuk nilai akhir, ' +
  'predikat, peringkat, kelengkapan rapor, atau kenaikan; bobot diabaikan dan disimpan 0).';

const semesterGradingStatusSchema = z.object({
  semesterId: z.uuid(),
  frozen: z.boolean().describe('Semester punya salinan beku; false = mengikuti konfigurasi hidup'),
  origin: z
    .enum(FREEZE_ORIGINS)
    .nullable()
    .describe('Asal salinan: finalize, semester_closed, sync, backfill, manual'),
  frozenAt: z.iso.datetime().nullable(),
  matchesLive: z
    .boolean()
    .describe('Salinan sama isinya dengan konfigurasi hidup; selalu true bila belum beku'),
  finalClassCount: z.number().int().describe('Jumlah kelas yang rapornya final pada semester ini'),
  finalReportCount: z.number().int().describe('Jumlah rapor final (murid) pada semester ini'),
  settings: settingsSchema.describe(
    'Pengaturan efektif semester (salinan beku, atau konfigurasi hidup bila belum beku)',
  ),
  components: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      weight: z.number().int(),
      sort: z.number().int(),
      category: formativeMark,
      includeInFinal: notInFinalMark,
    }),
  ),
  criteriaCount: z
    .number()
    .int()
    .nullable()
    .describe('Jumlah KKTP dalam salinan; null bila semester belum beku'),
  objectiveCriteriaCount: z
    .number()
    .int()
    .optional()
    .describe('Jumlah kriteria per TP dalam salinan beku; ada hanya bila > 0'),
  objectiveAggregation: objectiveAggregationSchema
    .optional()
    .describe('Aturan agregasi TP semester ini; ada hanya bila bukan bawaan (`mean`)'),
  remedialPolicy: remedialPolicySchema
    .optional()
    .describe(
      'Kebijakan remedial semester ini (salinan beku bila ada); ada hanya bila bukan bawaan (`record_only`)',
    ),
  predicateSource: predicateSourceSchema
    .optional()
    .describe('Sumber predikat semester ini (salinan beku bila ada); ada hanya bila bukan bawaan (`school`)'),
});

const formativeSummary = z
  .object({
    average: z.number().describe('Rata-rata persen semua skor formatif murid pada mapel ini'),
    count: z.number().int().describe('Jumlah skor formatif yang terisi'),
  })
  .optional()
  .describe(
    'Umpan balik formatif, TERPISAH dari nilai akhir (tidak memengaruhi `final`, `predicate`, `belowKkm`, atau peringkat). ' +
      'Ada hanya bila murid punya skor di komponen formatif.',
  );

const syncedSemesterId = z
  .uuid()
  .optional()
  .describe(
    'Id semester aktif yang salinan beku konfigurasinya ikut ditulis ulang (aturan tulis-tembus); dihilangkan bila tidak ada.',
  );

const settingsWriteSchema = settingsReadSchema
  .omit({ activeSemesterConfig: true })
  .extend({ syncedSemesterId });

const settingsBody = z
  .object({
    kkm: z.number().int().min(1).max(100),
    predicateA: z.number().int().min(1).max(100),
    predicateB: z.number().int().min(1).max(100),
    predicateC: z.number().int().min(1).max(100),
    calculationMode: calculationModeSchema.optional(),
    objectiveAggregation: objectiveAggregationSchema
      .optional()
      .describe('Dihilangkan: aturan yang ada dipertahankan. `mean` mengembalikan ke bawaan.'),
    remedialPolicy: remedialPolicySchema
      .optional()
      .describe('Dihilangkan: kebijakan yang ada dipertahankan. `record_only` mengembalikan ke bawaan.'),
    predicateSource: predicateSourceSchema
      .optional()
      .describe('Dihilangkan: sumber yang ada dipertahankan. `school` mengembalikan ke bawaan.'),
  })
  .refine((b) => b.predicateA > b.predicateB && b.predicateB > b.predicateC && b.predicateC > 0, {
    message: 'Batas predikat harus berurutan: A > B > C > 0.',
    path: ['predicateA'],
  });

const componentSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  weight: z.number().int(),
  sort: z.number().int(),
  category: z.enum(COMPONENT_CATEGORIES).optional().describe(categoryDescription),
  includeInFinal: z
    .boolean()
    .optional()
    .describe(
      'Ikut nilai akhir. Selalu false pada komponen formatif; komponen sumatif boleh dikeluarkan (false).',
    ),
  assessmentCount: z.number().int().describe('Jumlah penilaian yang memakai komponen ini'),
});

const componentWriteSchema = componentSchema.extend({ syncedSemesterId });
const okSynced = ok.extend({ syncedSemesterId });

const componentBody = z.object({
  name: z.string().trim().min(1).max(60),
  weight: z
    .number()
    .int()
    .min(0)
    .max(100)
    .optional()
    .describe(
      'Bobot 1..100 untuk komponen sumatif yang ikut nilai akhir (wajib; selain itu 400 `invalid_component_category`). ' +
        'Diabaikan dan disimpan 0 pada komponen formatif.',
    ),
  sort: z.number().int().min(0).max(1000).optional(),
  category: z
    .enum(COMPONENT_CATEGORIES)
    .optional()
    .describe(categoryDescription + ' Dihilangkan: bawaan sumatif (POST) atau tetap (PUT).'),
  includeInFinal: z
    .boolean()
    .optional()
    .describe(
      'Ikut nilai akhir (bawaan true). Dipaksa false pada komponen formatif. Dihilangkan pada PUT: tetap.',
    ),
});

const assessmentSchema = z.object({
  id: z.uuid(),
  semesterId: z.uuid(),
  classId: z.uuid(),
  className: z.string(),
  subjectId: z.uuid(),
  subjectName: z.string(),
  componentId: z.uuid(),
  componentName: z.string(),
  category: z
    .enum(COMPONENT_CATEGORIES)
    .optional()
    .describe(
      'Kategori diturunkan dari komponen (konfigurasi efektif semester), tidak disimpan di penilaian.',
    ),
  includeInFinal: z.boolean().optional().describe('Komponen penilaian ini ikut nilai akhir (diturunkan).'),
  purpose: z
    .enum(ASSESSMENT_PURPOSES)
    .nullable()
    .optional()
    .describe(
      '`initial` = asesmen awal (diagnostik); hanya pada komponen formatif; tidak pernah masuk nilai akhir. null = biasa.',
    ),
  summativeScope: z
    .enum(SUMMATIVE_SCOPES)
    .nullable()
    .optional()
    .describe(
      'Lingkup sumatif (`material` atau `end_of_semester`); hanya pada komponen sumatif. null = tidak ditandai.',
    ),
  technique: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Teknik asesmen (test, observation, performance, practice, product, project, portfolio, assignment, other); null = tidak dicatat.',
    ),
  partLabel: z
    .string()
    .optional()
    .describe(
      'Bagian mapel yang dinilai (pengampu bersama), mis. "Sistem Komputer". Ada hanya bila diisi; hanya label.',
    ),
  objectives: z
    .array(
      z.object({
        id: z.uuid(),
        code: z.string().nullable(),
        description: z.string(),
        active: z.boolean().describe('false = TP sudah diganti versi baru atau dinonaktifkan'),
      }),
    )
    .describe(
      'Tujuan pembelajaran (TP) yang dikaitkan; satu skor penilaian berlaku untuk semuanya. Kosong = tanpa kaitan.',
    ),
  teacherId: z.uuid().nullable(),
  teacherName: z.string().nullable(),
  title: z.string(),
  date: z.string(),
  maxScore: z.number().int(),
  twinKey: z
    .uuid()
    .optional()
    .describe(
      'Penanda grup penilaian kembar lintas rombel (3B.5): penilaian dengan `twinKey` sama dibuat serentak, satu per rombel. ' +
        'Ada hanya pada penilaian yang punya grup; dihilangkan = penilaian biasa.',
    ),
  twinCount: z
    .number()
    .int()
    .optional()
    .describe(
      'Jumlah anggota grup kembar (termasuk penilaian ini); ada bersama `twinKey`. 1 = grup sudah menyusut.',
    ),
  filled: z.number().int().describe('Jumlah murid aktif atau lulusan kelas yang sudah punya skor'),
  total: z
    .number()
    .int()
    .describe('Jumlah murid aktif dan lulusan yang terdaftar di kelas (tahun ajaran kelas itu)'),
  canInput: z.boolean().describe('Pengguna ini boleh mengubah penilaian dan skornya'),
  locked: z
    .boolean()
    .describe(
      'Nilai dikunci (difinalisasi): skor dan data penilaian ditolak 409 `assessment_locked` sampai dibuka',
    ),
});

const assessmentBody = z.object({
  semesterId: z.uuid(),
  classId: z.uuid(),
  subjectId: z.uuid(),
  componentId: z.uuid(),
  title: z.string().trim().min(1).max(120),
  date: z.iso.date(),
  maxScore: z.number().int().min(1).max(1000).default(100),
  purpose: z
    .enum(ASSESSMENT_PURPOSES)
    .nullable()
    .optional()
    .describe(
      '`initial` (asesmen awal/diagnostik) hanya pada komponen formatif (400 `initial_requires_formative`).',
    ),
  summativeScope: z
    .enum(SUMMATIVE_SCOPES)
    .nullable()
    .optional()
    .describe(
      '`material` atau `end_of_semester`, hanya pada komponen sumatif (400 `scope_requires_summative`).',
    ),
  technique: z
    .enum(ASSESSMENT_TECHNIQUES)
    .nullable()
    .optional()
    .describe('Teknik asesmen; tanpa batasan komponen.'),
  partLabel: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .nullable()
    .optional()
    .describe(
      'Bagian mapel yang dinilai (pengampu bersama), mis. "Sistem Komputer"; hanya label, nilai akhir tetap satu per mapel. Pada PUT: dihilangkan = tetap, null = kosongkan.',
    ),
  objectiveIds: z
    .array(z.uuid())
    .max(100)
    .optional()
    .describe(
      'Tujuan pembelajaran (TP) yang dikaitkan, maksimal 20 (400 `too_many_objectives`); harus milik mapel penilaian ' +
        '(400 `objective_subject_mismatch`) dan aktif (400 `objective_inactive`). Pada PUT: dihilangkan = tetap, larik = ganti himpunan.',
    ),
  alsoClassIds: z
    .array(z.uuid())
    .max(100)
    .optional()
    .describe(
      'Hanya POST. Rombel lain yang ikut dibuatkan penilaian kembar serentak (mapel pilihan yang diajar satu guru untuk beberapa ' +
        'rombel). Maksimal 11 tambahan (total 12 rombel; 400 `too_many_twins`), tanpa duplikat dan tanpa `classId` (400 ' +
        '`invalid_twin_classes`). Dihilangkan atau kosong = perilaku biasa.',
    ),
});

const objectiveIdsBody = z.object({ objectiveIds: assessmentBody.shape.objectiveIds.unwrap() });

const assessmentUpdateBody = assessmentBody
  .pick({
    componentId: true,
    title: true,
    date: true,
    maxScore: true,
    purpose: true,
    summativeScope: true,
    technique: true,
    partLabel: true,
    objectiveIds: true,
  })
  .extend({
    applyToTwins: z
      .boolean()
      .optional()
      .describe(
        'Bawaan false (hanya penilaian ini). true menyebarkan judul, tanggal, skor maksimum, komponen, tanda, dan TP ke semua ' +
          'penilaian kembar; bila ada kembar yang diblokir, seluruhnya ditolak 409 `twin_blocked`.',
      ),
  });

/** 409 `twin_blocked` membawa daftar kembar yang menghalangi. */
const twinBlockedSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    blocked: z
      .array(
        z.object({
          classId: z.uuid(),
          className: z.string(),
          reason: z
            .string()
            .describe('Kode galat penghalang: `report_final`, `not_assignee`, `score_exceeds_max`, dst.'),
        }),
      )
      .optional()
      .describe('Hanya pada `twin_blocked`.'),
  }),
});

const scopeQuery = z.object({ semesterId: z.uuid(), classId: z.uuid(), subjectId: z.uuid() });

const predicateEnum = z.enum(['A', 'B', 'C', 'D']);

/** Penilaian: pengaturan KKM/predikat, komponen berbobot, penilaian per kelas+mapel, skor, dan rekap. Modul `grades`. */
export async function gradingRoutes(instance: FastifyInstance) {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const tenant = <T>(request: { ctx?: TenantContext; server: FastifyInstance }, fn: (tx: Tx) => Promise<T>) =>
    withTenant(request.server.tenantDb, [(request.ctx as TenantContext).schoolId], fn);

  /* ---------- Rujukan ---------- */

  async function requireComponent(tx: Tx, componentId: string) {
    const [c] = await tx
      .select({ id: gradeComponent.id })
      .from(gradeComponent)
      .where(eq(gradeComponent.id, componentId));
    if (!c) throw invalidRef('Komponen penilaian tidak ditemukan.');
  }

  /**
   * Periksa tanda penilaian (`purpose`, `summativeScope`) terhadap kategori EFEKTIF komponen pada semester itu (salinan beku bila
   * ada). 400 `initial_requires_formative` / `scope_requires_summative`.
   */
  async function assertTags(
    tx: Tx,
    semesterId: string,
    componentId: string,
    tags: { purpose?: string | null | undefined; summativeScope?: string | null | undefined },
  ) {
    if (!tags.purpose && !tags.summativeScope) return;
    const eff = await effectiveComponent(tx, semesterId, componentId);
    if (!eff) return;
    const err = validateAssessmentTags(tags, eff.category);
    if (err) throw new HttpError(400, err.code, err.message);
  }

  /** Rujukan ke baris sekolah lain tidak ditolak FK; pencarian di transaksi tenant hanya melihat sekolah ini. */
  async function requireRefs(
    tx: Tx,
    refs: { semesterId: string; classId: string; subjectId: string; componentId: string },
  ) {
    const [sem] = await tx.select().from(semester).where(eq(semester.id, refs.semesterId));
    if (!sem) throw invalidRef('Semester tidak ditemukan.');
    const [cls] = await tx.select().from(classRoom).where(eq(classRoom.id, refs.classId));
    if (!cls) throw invalidRef('Kelas tidak ditemukan.');
    if (cls.academicYearId !== sem.academicYearId) {
      throw invalidRef('Semester dan kelas harus berada pada tahun ajaran yang sama.');
    }
    const [sub] = await tx.select({ id: subject.id }).from(subject).where(eq(subject.id, refs.subjectId));
    if (!sub) throw invalidRef('Mata pelajaran tidak ditemukan.');
    await requireComponent(tx, refs.componentId);
  }

  async function loadAssessment(tx: Tx, id: string) {
    const [a] = await tx.select().from(assessment).where(eq(assessment.id, id));
    if (!a) throw notFound('Penilaian');
    return a;
  }

  function assertUnlocked(a: { lockedAt: Date | null }) {
    if (a.lockedAt)
      throw new HttpError(
        409,
        'assessment_locked',
        'Nilai penilaian ini dikunci. Buka kunci dulu untuk mengubahnya.',
      );
  }

  /* ---------- Tampilan penilaian ---------- */

  async function assessmentViews(
    tx: Tx,
    ctx: TenantContext,
    filter: {
      id?: string;
      semesterId?: string | undefined;
      classId?: string | undefined;
      subjectId?: string | undefined;
    },
  ) {
    const conds = [
      filter.id ? eq(assessment.id, filter.id) : undefined,
      filter.semesterId ? eq(assessment.semesterId, filter.semesterId) : undefined,
      filter.classId ? eq(assessment.classId, filter.classId) : undefined,
      filter.subjectId ? eq(assessment.subjectId, filter.subjectId) : undefined,
    ].filter((c) => c !== undefined);
    const rows = await tx
      .select({
        a: assessment,
        className: classRoom.name,
        subjectName: subject.name,
        componentName: gradeComponent.name,
        componentCategory: gradeComponent.category,
        componentInFinal: gradeComponent.includeInFinal,
        teacherName: teacher.fullName,
      })
      .from(assessment)
      .innerJoin(classRoom, eq(classRoom.id, assessment.classId))
      .innerJoin(subject, eq(subject.id, assessment.subjectId))
      .innerJoin(gradeComponent, eq(gradeComponent.id, assessment.componentId))
      .leftJoin(teacher, eq(teacher.id, assessment.teacherId))
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(desc(assessment.date), asc(assessment.title));

    const wide = isWide(ctx);
    const mine = await myAssignments(tx, ctx);
    const visible = rows.filter((r) => wide || teaches(mine, r.a.classId, r.a.subjectId));
    if (visible.length === 0) return [];

    const classIds = [...new Set(visible.map((r) => r.a.classId))];
    const totals = await tx
      .select({ classId: enrollment.classId, n: count() })
      .from(enrollment)
      .innerJoin(student, eq(student.id, enrollment.studentId))
      .innerJoin(classRoom, eq(classRoom.id, enrollment.classId))
      .where(
        and(
          inArray(enrollment.classId, classIds),
          eq(enrollment.academicYearId, classRoom.academicYearId),
          isNull(student.deletedAt),
          inArray(student.status, ['active', 'graduated']),
        ),
      )
      .groupBy(enrollment.classId);
    const filled = await tx
      .select({ assessmentId: score.assessmentId, n: count() })
      .from(score)
      .innerJoin(assessment, eq(assessment.id, score.assessmentId))
      .innerJoin(
        enrollment,
        and(eq(enrollment.studentId, score.studentId), eq(enrollment.classId, assessment.classId)),
      )
      .innerJoin(student, eq(student.id, score.studentId))
      .innerJoin(classRoom, eq(classRoom.id, assessment.classId))
      .where(
        and(
          inArray(
            score.assessmentId,
            visible.map((r) => r.a.id),
          ),
          sql`${score.value} is not null`,
          eq(enrollment.academicYearId, classRoom.academicYearId),
          isNull(student.deletedAt),
          inArray(student.status, ['active', 'graduated']),
        ),
      )
      .groupBy(score.assessmentId);

    // Mapel pilihan (3B.2): `total` dan `filled` hanya atas murid yang mengambil mapel itu. Tanpa penanda partisipasi peta
    // kosong dan kedua angka di atas dipakai apa adanya (hasil identik).
    const takersByPair = await takersForPairs(
      tx,
      visible.map((r) => ({ classId: r.a.classId, semesterId: r.a.semesterId, subjectId: r.a.subjectId })),
    );
    const narrowed = new Map<string, { filled: number; total: number }>();
    if (takersByPair.size > 0) {
      const marked = visible.filter((r) => takersByPair.has(pairKey(r.a)));
      const markedClassIds = [...new Set(marked.map((r) => r.a.classId))];
      const members = await tx
        .select({ classId: enrollment.classId, studentId: enrollment.studentId })
        .from(enrollment)
        .innerJoin(student, eq(student.id, enrollment.studentId))
        .innerJoin(classRoom, eq(classRoom.id, enrollment.classId))
        .where(
          and(
            inArray(enrollment.classId, markedClassIds),
            eq(enrollment.academicYearId, classRoom.academicYearId),
            isNull(student.deletedAt),
            inArray(student.status, ['active', 'graduated']),
          ),
        );
      const scored = await tx
        .select({ assessmentId: score.assessmentId, studentId: score.studentId })
        .from(score)
        .where(
          and(
            inArray(
              score.assessmentId,
              marked.map((r) => r.a.id),
            ),
            sql`${score.value} is not null`,
          ),
        );
      for (const r of marked) {
        const takers = takersByPair.get(pairKey(r.a))!;
        const roster = new Set(members.filter((m) => m.classId === r.a.classId).map((m) => m.studentId));
        narrowed.set(r.a.id, {
          total: [...roster].filter((id) => takers.has(id)).length,
          filled: scored.filter(
            (x) => x.assessmentId === r.a.id && roster.has(x.studentId) && takers.has(x.studentId),
          ).length,
        });
      }
    }

    // Kategori diturunkan dari konfigurasi EFEKTIF semester (salinan beku bila ada), sama dengan yang dipakai penghitung.
    const effective = new Map<
      string,
      Map<string, { category: ComponentCategory; includeInFinal: boolean }>
    >();
    for (const semId of new Set(visible.map((r) => r.a.semesterId))) {
      effective.set(semId, new Map((await loadGradingConfig(tx, semId)).components.map((c) => [c.id, c])));
    }
    const linked = await objectivesOfAssessments(
      tx,
      visible.map((r) => r.a.id),
    );
    // Penilaian kembar (3B.5): `twinKey`/`twinCount` sparse, hanya pada penilaian yang punya grup.
    const twinKeys = [...new Set(visible.flatMap((r) => (r.a.twinKey ? [r.a.twinKey] : [])))];
    const twinCounts = twinKeys.length
      ? new Map(
          (
            await tx
              .select({ key: assessment.twinKey, n: count() })
              .from(assessment)
              .where(inArray(assessment.twinKey, twinKeys))
              .groupBy(assessment.twinKey)
          ).map((t) => [t.key, t.n]),
        )
      : new Map<string | null, number>();
    const configure = ctx.permissions.has('grade:configure');
    const input = ctx.permissions.has('grade:input');
    return visible.map((r) => ({
      id: r.a.id,
      semesterId: r.a.semesterId,
      classId: r.a.classId,
      className: r.className,
      subjectId: r.a.subjectId,
      subjectName: r.subjectName,
      componentId: r.a.componentId,
      componentName: r.componentName,
      category:
        effective.get(r.a.semesterId)?.get(r.a.componentId)?.category ??
        (r.componentCategory as ComponentCategory),
      includeInFinal:
        effective.get(r.a.semesterId)?.get(r.a.componentId)?.includeInFinal ?? r.componentInFinal,
      purpose: r.a.purpose as 'initial' | null,
      summativeScope: r.a.summativeScope as 'material' | 'end_of_semester' | null,
      technique: r.a.technique,
      ...(r.a.partLabel ? { partLabel: r.a.partLabel } : {}),
      objectives: linked.get(r.a.id) ?? [],
      teacherId: r.a.teacherId,
      teacherName: r.teacherName,
      title: r.a.title,
      date: r.a.date,
      maxScore: r.a.maxScore,
      ...(r.a.twinKey ? { twinKey: r.a.twinKey, twinCount: twinCounts.get(r.a.twinKey) ?? 1 } : {}),
      filled: narrowed.get(r.a.id)?.filled ?? filled.find((f) => f.assessmentId === r.a.id)?.n ?? 0,
      total: narrowed.get(r.a.id)?.total ?? totals.find((t) => t.classId === r.a.classId)?.n ?? 0,
      canInput: configure || (input && teaches(mine, r.a.classId, r.a.subjectId)),
      locked: r.a.lockedAt !== null,
    }));
  }

  /**
   * Aturan agregasi TP dan kebijakan remedial hidup sekolah sebagai penanda sparse: hanya bila bukan bawaan, supaya respons lama
   * tidak berubah.
   */
  async function aggregationMark(tx: Tx) {
    const [s] = await tx
      .select({
        v: gradingSetting.objectiveAggregation,
        r: gradingSetting.remedialPolicy,
        p: gradingSetting.predicateSource,
        e: gradingSetting.eraporFullScore,
      })
      .from(gradingSetting);
    const v = s?.v;
    const r = s?.r;
    return {
      ...(v === 'latest' || v === 'max' ? { objectiveAggregation: v as 'latest' | 'max' } : {}),
      ...(r && r !== 'record_only' ? { remedialPolicy: r as (typeof REMEDIAL_POLICIES)[number] } : {}),
      ...(s?.p === 'criteria' ? { predicateSource: 'criteria' as const } : {}),
      ...(s?.e != null && s.e !== 100 ? { eraporFullScore: s.e } : {}),
    };
  }

  /* ---------- Pengaturan ---------- */

  app.get(
    '/v1/grading/settings',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Pengaturan penilaian',
        description:
          'Izin: `grade:read`; modul `grades`. KKM sekolah, batas predikat A/B/C, dan `calculationMode`. Sekolah yang ' +
          'belum mengaturnya mendapat nilai bawaan (KKM 75; A 90, B 80, C 70; `weighted_average`). KKM sekolah adalah ' +
          'jatuhan terakhir; mapel bisa punya KKM sendiri lewat KKTP (`/v1/achievement-criteria`). Jumlah bobot ' +
          'komponen (dari `GET /v1/grading/components`) harus 100 agar mode `percentage` bisa dipilih. Bila semester aktif ' +
          'punya salinan beku konfigurasi, respons membawa `activeSemesterConfig` (asal, waktu, `matchesLive`, `hasFinal`) ' +
          'supaya layar pengaturan dapat memperingatkan sebelum menyimpan; dihilangkan bila tidak ada salinan.',
        headers: schoolHeader,
        response: { 200: settingsReadSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const settings = { ...(await loadSettings(tx)), ...(await aggregationMark(tx)) };
        const active = await activeSemesterConfig(tx, ctx.schoolId);
        return active
          ? { ...settings, activeSemesterConfig: { ...active, frozenAt: active.frozenAt.toISOString() } }
          : settings;
      });
    },
  );

  app.put(
    '/v1/grading/erapor-rule',
    {
      onRequest: configureGate,
      schema: {
        tags: tag,
        summary: 'Ubah ambang nilai penuh aturan e-Rapor',
        description:
          'Izin: `grade:configure`; modul `grades`. `eraporFullScore` 1..100 (100 = bawaan e-Rapor). Dipakai layar Ketercapaian TP ' +
          'untuk menandai murid yang belum sesuai aturan impor e-Rapor. Tidak memengaruhi nilai, predikat, atau rapor, tidak ikut ' +
          'salinan beku semester, dan tetap boleh diubah walau semester aktif punya rapor final. Diaudit (`grading.erapor_rule`).',
        headers: schoolHeader,
        body: z.object({ eraporFullScore: eraporFullScoreSchema }),
        response: { 200: z.object({ eraporFullScore: eraporFullScoreSchema }), ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const value = request.body.eraporFullScore;
        const stored = value === 100 ? null : value;
        const [current] = await tx.select({ id: gradingSetting.schoolId }).from(gradingSetting);
        if (current) {
          await tx
            .update(gradingSetting)
            .set({ eraporFullScore: stored, updatedAt: new Date() })
            .where(eq(gradingSetting.schoolId, ctx.schoolId));
        } else {
          await tx.insert(gradingSetting).values({ schoolId: ctx.schoolId, eraporFullScore: stored });
        }
        await audit(tx, ctx, 'grading.erapor_rule', 'grading_setting', ctx.schoolId, {
          eraporFullScore: value,
        });
        return { eraporFullScore: value };
      });
    },
  );

  /* ---------- Konfigurasi beku per semester ---------- */

  async function semesterStatusView(tx: Tx, schoolId: string, semesterId: string) {
    const st = await semesterGradingStatus(tx, schoolId, semesterId);
    const cfg = await loadGradingConfig(tx, semesterId);
    const aggregation = await cfg.objectiveAggregation(tx);
    const remedialPolicy = await cfg.remedialPolicy(tx);
    const predicateSource = await cfg.predicateSource(tx);
    return {
      semesterId,
      frozen: st.frozen,
      origin: st.origin,
      frozenAt: st.frozenAt ? st.frozenAt.toISOString() : null,
      matchesLive: st.matchesLive,
      finalClassCount: st.finalClassCount,
      finalReportCount: st.finalReportCount,
      settings: cfg.settings,
      components: cfg.components.map(({ category, includeInFinal, ...c }) => ({
        ...c,
        ...categoryMarks({ category, includeInFinal }),
      })),
      criteriaCount: st.row && Array.isArray(st.row.criteria) ? st.row.criteria.length : null,
      // Sparse (tahap 3.3): ada hanya bila bukan bawaan, jadi respons semester tanpa fitur itu tidak berubah.
      ...(st.row && Array.isArray(st.row.objectiveCriteria) && st.row.objectiveCriteria.length > 0
        ? { objectiveCriteriaCount: st.row.objectiveCriteria.length }
        : {}),
      ...(aggregation !== 'mean' ? { objectiveAggregation: aggregation } : {}),
      ...(remedialPolicy !== 'record_only' ? { remedialPolicy } : {}),
      ...(predicateSource !== 'school' ? { predicateSource } : {}),
    };
  }

  const requireSemester = async (tx: Tx, id: string) => {
    const [sem] = await tx.select({ id: semester.id }).from(semester).where(eq(semester.id, id));
    if (!sem) throw notFound('Semester');
  };

  app.get(
    '/v1/semesters/:id/grading-config',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Status konfigurasi nilai beku satu semester',
        description:
          'Izin: `grade:read`; modul `grades`. Konfigurasi nilai (KKM, predikat, mode, komponen, KKTP) sebuah semester: ' +
          '`frozen` false berarti semester mengikuti konfigurasi hidup; true berarti semester memakai salinan beku ' +
          '(`origin`: `finalize` saat rapor pertama difinalkan, `semester_closed` saat semester ditinggalkan, `sync` sinkron ' +
          'ulang atau tulis-tembus, `backfill` data lama, `manual`). `matchesLive` membandingkan salinan dengan konfigurasi ' +
          'hidup saat ini. `finalClassCount`/`finalReportCount` = jumlah kelas dan rapor final semester itu. `settings` dan ' +
          '`components` adalah konfigurasi efektif semester. 404 `not_found` bila semester bukan milik sekolah ini.',
        headers: schoolHeader,
        params: idParams,
        response: { 200: semesterGradingStatusSchema, 404: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        await requireSemester(tx, request.params.id);
        return semesterStatusView(tx, ctx.schoolId, request.params.id);
      });
    },
  );

  app.post(
    '/v1/semesters/:id/grading-config/sync',
    {
      onRequest: configureGate,
      schema: {
        tags: tag,
        summary: 'Terapkan pengaturan nilai terkini ke satu semester',
        description:
          'Izin: `grade:configure`; modul `grades`. Menimpa salinan beku semester dengan konfigurasi hidup saat ini ' +
          '(membuatnya bila belum ada; asal `sync`). Untuk mengoreksi semester lama: buka kembali rapor semua kelasnya, ' +
          'sinkronkan, lalu finalkan lagi. Ditolak 409 `report_final` selama semester itu masih punya rapor final ' +
          '(pesan menyebut kelasnya). Idempoten: bila salinan sudah sama dengan konfigurasi hidup tidak ada yang ditulis ' +
          'dan `changed` false. Diaudit (`grading_config.sync`) dan bergantian dengan finalisasi rapor per sekolah (kunci ' +
          'bersama). 404 `not_found` bila semester bukan milik sekolah ini. Respons sama dengan ' +
          '`GET /v1/semesters/{id}/grading-config` ditambah `changed`.',
        headers: schoolHeader,
        params: idParams,
        response: {
          200: semesterGradingStatusSchema.extend({
            changed: z.boolean().describe('Salinan ditulis (dibuat atau berubah isinya)'),
          }),
          404: errorSchema,
          409: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        await requireSemester(tx, request.params.id);
        const { changed } = await syncSemesterGradingConfig(tx, ctx, request.params.id);
        return { ...(await semesterStatusView(tx, ctx.schoolId, request.params.id)), changed };
      });
    },
  );

  app.put(
    '/v1/grading/settings',
    {
      onRequest: configureGate,
      schema: {
        tags: tag,
        summary: 'Ubah pengaturan penilaian',
        description:
          'Izin: `grade:configure`; modul `grades`. `kkm` bilangan bulat 1..100 (desimal ditolak; KKM desimal lewat ' +
          'KKTP per mapel); batas predikat harus berurutan `predicateA` > `predicateB` > `predicateC` > 0 (selain itu ' +
          '400 galat validasi). `calculationMode` opsional (`weighted_average` bawaan, `percentage`, `simple_average`; rumus di skema); bila dihilangkan, nilai yang ada ' +
          'dipertahankan. Memilih `percentage` ditolak 400 `weights_sum_invalid` bila jumlah bobot komponen yang dihitung (sumatif dan ikut ' +
          'nilai akhir; komponen formatif tidak ikut) bukan 100 (mode lain tidak ' +
          'memeriksa jumlah bobot; bila `calculationMode` dihilangkan, jumlah bobot tidak diperiksa). ' +
          'Ditolak 409 `report_final` selama semester aktif punya rapor final (buka kembali rapornya lebih dulu).' +
          ' Aturan tulis-tembus: bila semester aktif punya salinan konfigurasi beku, tidak punya rapor final, dan salinannya bukan kunci manual, ' +
          'salinan itu ikut ditulis ulang dari konfigurasi hidup di transaksi yang sama, dicatat di audit (`grading_config.sync`), dan respons membawa ' +
          '`syncedSemesterId` (dihilangkan bila tidak ada yang disinkronkan). Semester nonaktif yang beku tidak pernah berubah oleh perubahan ini. ' +
          'Penulisan konfigurasi bergantian dengan finalisasi rapor per sekolah (kunci bersama). `objectiveAggregation` opsional ' +
          '(`mean` bawaan, `latest`, `max`) mengatur agregasi ketercapaian TP dari beberapa penilaian sumatif; dihilangkan = ' +
          'tetap; ikut salinan beku semester (semester beku tidak berubah) dan dijaga `report_final` seperti bobot dan KKM. ' +
          '`remedialPolicy` opsional (`record_only` bawaan, `replace_latest`, `max`, `cap_at_criteria`, `mean_with_original`) mengatur ' +
          'nilai efektif remedial untuk nilai akhir dan ketercapaian TP (skor asli tidak pernah ditimpa); dihilangkan = tetap; ' +
          'ikut salinan beku semester dan dijaga `report_final` dengan aturan yang sama. `predicateSource` opsional (`school` bawaan, ' +
          '`criteria` = batas predikat KKTP mapel bila diisi); dihilangkan = tetap; ikut salinan beku dan `report_final` yang sama.',
        headers: schoolHeader,
        body: settingsBody,
        response: { 200: settingsWriteSchema, 400: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        await lockGradingConfig(tx, ctx.schoolId);
        if (request.body.calculationMode === 'percentage') {
          // Hanya komponen yang dihitung (sumatif dan ikut nilai akhir); komponen formatif tidak ikut jumlah.
          const sum = countedWeightSum(await loadComponents(tx));
          if (sum !== 100) {
            throw new HttpError(
              400,
              'weights_sum_invalid',
              `Mode persentase mensyaratkan jumlah bobot komponen sumatif tepat 100 (sekarang ${sum}). Sesuaikan bobot komponen lebih dulu.`,
            );
          }
        }
        await assertLiveGradingConfigEditable(tx, ctx.schoolId);
        await tx
          .insert(gradingSetting)
          .values({ schoolId: ctx.schoolId, ...request.body })
          .onConflictDoUpdate({
            target: gradingSetting.schoolId,
            set: { ...request.body, updatedAt: new Date() },
          });
        await audit(tx, ctx, 'grading.settings_update', 'grading_setting', ctx.schoolId, request.body);
        const synced = await syncActiveSemesterFreeze(tx, ctx);
        return {
          ...(await loadSettings(tx)),
          ...(await aggregationMark(tx)),
          ...(synced ? { syncedSemesterId: synced } : {}),
        };
      });
    },
  );

  /* ---------- Komponen ---------- */

  async function componentViews(tx: Tx) {
    const rows = await loadComponents(tx);
    const counts = await tx
      .select({ id: assessment.componentId, n: count() })
      .from(assessment)
      .groupBy(assessment.componentId);
    return rows.map((c) => ({ ...c, assessmentCount: counts.find((x) => x.id === c.id)?.n ?? 0 }));
  }

  const invalidCategory = (e: { code: string; message: string }) => new HttpError(400, e.code, e.message);

  app.get(
    '/v1/grading/components',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Daftar komponen penilaian',
        description:
          'Izin: `grade:read`; modul `grades`. Komponen berbobot (mis. Tugas, UTS), urut `sort` lalu nama. ' +
          '`assessmentCount` = jumlah penilaian yang memakainya. Pemakaian bobot bergantung mode nilai akhir: dinormalisasi pada ' +
          '`weighted_average`, diabaikan pada `simple_average`, dan harus berjumlah 100 pada `percentage`.',
        headers: schoolHeader,
        response: { 200: z.array(componentSchema), ...guarded },
      },
    },
    async (request) => tenant(request, (tx) => componentViews(tx)),
  );

  app.post(
    '/v1/grading/components',
    {
      onRequest: configureGate,
      schema: {
        tags: tag,
        summary: 'Tambah komponen penilaian',
        description:
          'Izin: `grade:configure`; modul `grades`. Nama unik di sekolah (409 `conflict`). `category` `summative` (bawaan) atau ' +
          '`formative` (umpan balik, tidak pernah masuk nilai akhir; `includeInFinal` dipaksa false dan bobot diabaikan, disimpan 0). ' +
          '`weight` 1..100 wajib untuk komponen sumatif yang ikut nilai akhir (selain itu 400 `invalid_component_category`). Jumlah bobot ' +
          'tidak harus 100 pada mode `weighted_average` (dinormalisasi saat nilai akhir dihitung) dan `simple_average` (bobot ' +
          'diabaikan), tetapi mode `percentage` mensyaratkan jumlah 100 (dicek saat memilih mode itu di `PUT /v1/grading/settings`; ' +
          'bobot yang diubah sesudahnya tidak diperiksa ulang, hasil `percentage` tetap dibatasi 0..100). ' +
          '`sort` bawaan: paling akhir. Tidak dijaga `report_final` (komponen baru belum punya penilaian, jadi tidak mengubah angka yang ada).' +
          ' Aturan tulis-tembus: bila semester aktif punya salinan konfigurasi beku, tidak punya rapor final, dan salinannya bukan kunci manual, ' +
          'salinan itu ikut ditulis ulang dari konfigurasi hidup di transaksi yang sama, dicatat di audit (`grading_config.sync`), dan respons membawa ' +
          '`syncedSemesterId` (dihilangkan bila tidak ada yang disinkronkan). Semester nonaktif yang beku tidak pernah berubah oleh perubahan ini. ' +
          'Penulisan konfigurasi bergantian dengan finalisasi rapor per sekolah (kunci bersama).',
        headers: schoolHeader,
        body: componentBody,
        response: { 201: componentWriteSchema, 400: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request, reply) => {
      const ctx = request.ctx as TenantContext;
      const created = await conflictAs409('Nama komponen itu sudah ada.', () =>
        tenant(request, async (tx) => {
          await lockGradingConfig(tx, ctx.schoolId);
          const norm = normalizeComponentInput(request.body);
          if (!norm.ok) throw invalidCategory(norm.error);
          const existing = await loadComponents(tx);
          const sort = request.body.sort ?? Math.max(-1, ...existing.map((c) => c.sort)) + 1;
          const [row] = await tx
            .insert(gradeComponent)
            .values({ schoolId: ctx.schoolId, name: request.body.name, ...norm.value, sort })
            .returning({ id: gradeComponent.id });
          await audit(tx, ctx, 'grading.component_create', 'grade_component', row!.id, {
            name: request.body.name,
            ...norm.value,
          });
          const synced = await syncActiveSemesterFreeze(tx, ctx);
          const view = (await componentViews(tx)).find((c) => c.id === row!.id)!;
          return synced ? { ...view, syncedSemesterId: synced } : view;
        }),
      );
      return reply.code(201).send(created);
    },
  );

  app.put(
    '/v1/grading/components/:id',
    {
      onRequest: configureGate,
      schema: {
        tags: tag,
        summary: 'Ubah komponen penilaian',
        description:
          'Izin: `grade:configure`; modul `grades`. Nama unik (409 `conflict`); 404 `not_found` bila tak ada. ' +
          'Mengubah bobot atau kategori (`category`, `includeInFinal`) langsung memengaruhi nilai akhir semua penilaian yang ada, jadi ' +
          'ditolak 409 `report_final` selama semester aktif punya rapor final. Kunci `category`/`includeInFinal`/`weight` yang ' +
          'dihilangkan dipertahankan; komponen formatif memaksa `includeInFinal` false dan bobot 0; bobot sumatif yang ikut nilai ' +
          'akhir 1..100 (400 `invalid_component_category`). Bobot tidak dinormalisasi pada mode `percentage`; jumlahnya ' +
          'diperiksa saat mode itu dipilih, bukan di sini.' +
          ' Aturan tulis-tembus: bila semester aktif punya salinan konfigurasi beku, tidak punya rapor final, dan salinannya bukan kunci manual, ' +
          'salinan itu ikut ditulis ulang dari konfigurasi hidup di transaksi yang sama, dicatat di audit (`grading_config.sync`), dan respons membawa ' +
          '`syncedSemesterId` (dihilangkan bila tidak ada yang disinkronkan). Semester nonaktif yang beku tidak pernah berubah oleh perubahan ini. ' +
          'Penulisan konfigurasi bergantian dengan finalisasi rapor per sekolah (kunci bersama).',
        headers: schoolHeader,
        params: idParams,
        body: componentBody,
        response: {
          200: componentWriteSchema,
          400: errorSchema,
          404: errorSchema,
          409: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return conflictAs409('Nama komponen itu sudah ada.', () =>
        tenant(request, async (tx) => {
          const [current] = await tx
            .select()
            .from(gradeComponent)
            .where(eq(gradeComponent.id, request.params.id));
          if (!current) throw notFound('Komponen');
          const norm = normalizeComponentInput(request.body, {
            category: current.category as ComponentCategory,
            includeInFinal: current.includeInFinal,
            weight: current.weight,
          });
          if (!norm.ok) throw invalidCategory(norm.error);
          // Mengubah kategori atau bobot mengubah nilai akhir yang ada: dijaga report_final seperti bobot.
          await assertLiveGradingConfigEditable(tx, ctx.schoolId);
          await tx
            .update(gradeComponent)
            .set({
              name: request.body.name,
              ...norm.value,
              sort: request.body.sort ?? current.sort,
            })
            .where(eq(gradeComponent.id, request.params.id));
          await audit(tx, ctx, 'grading.component_update', 'grade_component', request.params.id, {
            name: request.body.name,
            ...norm.value,
          });
          const synced = await syncActiveSemesterFreeze(tx, ctx);
          const view = (await componentViews(tx)).find((c) => c.id === request.params.id)!;
          return synced ? { ...view, syncedSemesterId: synced } : view;
        }),
      );
    },
  );

  app.delete(
    '/v1/grading/components/:id',
    {
      onRequest: configureGate,
      schema: {
        tags: tag,
        summary: 'Hapus komponen penilaian',
        description:
          'Izin: `grade:configure`; modul `grades`. Ditolak 409 `in_use` bila sudah dipakai penilaian; 404 ' +
          '`not_found` bila tak ada. Tidak dijaga `report_final` (komponen yang dipakai penilaian tak bisa dihapus).' +
          ' Aturan tulis-tembus: bila semester aktif punya salinan konfigurasi beku, tidak punya rapor final, dan salinannya bukan kunci manual, ' +
          'salinan itu ikut ditulis ulang dari konfigurasi hidup di transaksi yang sama, dicatat di audit (`grading_config.sync`), dan respons membawa ' +
          '`syncedSemesterId` (dihilangkan bila tidak ada yang disinkronkan). Semester nonaktif yang beku tidak pernah berubah oleh perubahan ini. ' +
          'Penulisan konfigurasi bergantian dengan finalisasi rapor per sekolah (kunci bersama).',
        headers: schoolHeader,
        params: idParams,
        response: { 200: okSynced, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const id = request.params.id;
      return tenant(request, async (tx) => {
        await lockGradingConfig(tx, ctx.schoolId);
        const [current] = await tx.select().from(gradeComponent).where(eq(gradeComponent.id, id));
        if (!current) throw notFound('Komponen');
        const [used] = await tx.select({ n: count() }).from(assessment).where(eq(assessment.componentId, id));
        if ((used?.n ?? 0) > 0) {
          throw new HttpError(409, 'in_use', 'Komponen ini sudah dipakai penilaian; ubah saja bobotnya.');
        }
        await tx.delete(gradeComponent).where(eq(gradeComponent.id, id));
        await audit(tx, ctx, 'grading.component_delete', 'grade_component', id, { name: current.name });
        const synced = await syncActiveSemesterFreeze(tx, ctx);
        return { ok: true as const, ...(synced ? { syncedSemesterId: synced } : {}) };
      });
    },
  );

  app.post(
    '/v1/grading/components/defaults',
    {
      onRequest: configureGate,
      schema: {
        tags: tag,
        summary: 'Pasang komponen bawaan',
        description:
          'Izin: `grade:configure`; modul `grades`. Membuat Tugas (20), Ulangan Harian (30), UTS (20), dan UAS (30) ' +
          'hanya bila sekolah belum punya komponen; selain itu 409 `not_empty`. Tidak dijaga `report_final`. Bila aturan ' +
          'tulis-tembus berjalan (semester aktif beku tanpa rapor final), id semesternya dikirim di header respons `x-synced-semester-id` ' +
          '(badan respons berupa larik, jadi tidak ada tempat untuk `syncedSemesterId`).',
        headers: schoolHeader,
        response: { 201: z.array(componentSchema), 409: errorSchema, ...guarded },
      },
    },
    async (request, reply) => {
      const ctx = request.ctx as TenantContext;
      let synced: string | null = null;
      const created = await tenant(request, async (tx) => {
        await lockGradingConfig(tx, ctx.schoolId);
        if ((await loadComponents(tx)).length > 0) {
          throw new HttpError(409, 'not_empty', 'Sekolah sudah punya komponen penilaian.');
        }
        await tx.insert(gradeComponent).values(
          DEFAULT_COMPONENTS.map((c, i) => ({
            schoolId: ctx.schoolId,
            name: c.name,
            weight: c.weight,
            sort: i,
          })),
        );
        await audit(tx, ctx, 'grading.components_defaults', 'grade_component', ctx.schoolId);
        synced = await syncActiveSemesterFreeze(tx, ctx);
        return componentViews(tx);
      });
      if (synced) reply.header('x-synced-semester-id', synced);
      return reply.code(201).send(created);
    },
  );

  /* ---------- Penilaian ---------- */

  app.get(
    '/v1/grading/my-assignments',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Pasangan kelas dan mapel yang boleh dilihat pengguna',
        description:
          'Izin: `grade:read`; modul `grades`. `all: true` untuk pemegang `grade:configure`, kepala sekolah, dan ' +
          'kurikulum (semua kelas dan mapel; `items` kosong). Pengguna lain mendapat pasangan (kelas, mapel) yang ia ' +
          'ampu, dipakai web untuk menyaring pilihan mapel.',
        headers: schoolHeader,
        response: {
          200: z.object({
            all: z.boolean(),
            items: z.array(z.object({ classId: z.uuid(), subjectId: z.uuid() })),
          }),
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      if (isWide(ctx)) return { all: true, items: [] };
      return tenant(request, async (tx) => ({ all: false, items: await myAssignments(tx, ctx) }));
    },
  );

  app.get(
    '/v1/assessments',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Daftar penilaian',
        description:
          'Izin: `grade:read`; modul `grades`. Filter `semesterId`, `classId`, `subjectId` (opsional), terbaru lebih ' +
          'dulu. Pemegang `grade:configure`, kepala sekolah, dan kurikulum melihat semuanya; pengguna lain hanya ' +
          'penilaian untuk pasangan (kelas, mapel) yang ia ampu (daftar kosong bila tidak mengampu). `filled`/`total` ' +
          'menghitung murid aktif dan lulusan kelas.',
        headers: schoolHeader,
        querystring: z.object({
          semesterId: z.uuid().optional(),
          classId: z.uuid().optional(),
          subjectId: z.uuid().optional(),
        }),
        response: { 200: z.array(assessmentSchema), ...guarded },
      },
    },
    async (request) =>
      tenant(request, (tx) => assessmentViews(tx, request.ctx as TenantContext, request.query)),
  );

  app.post(
    '/v1/assessments',
    {
      onRequest: inputGate,
      schema: {
        tags: tag,
        summary: 'Buat penilaian',
        description:
          'Izin: `grade:input`; modul `grades`. Boleh bagi pemegang `grade:configure` atau guru yang mengampu ' +
          'kelas dan mapel itu, sebagai guru utama atau pengampu bersama (selain itu 403). `partLabel` (opsional) menandai ' +
          'bagian mapel yang dinilai; nilai akhir mapel tetap satu dari semua penilaian. Semester, kelas, mapel, dan komponen harus milik sekolah ini dan ' +
          'semester sama tahun ajarannya dengan kelas (400 `invalid_reference`). `maxScore` 1..1000 (bawaan 100). ' +
          'Ditolak 409 `report_final` bila rapor kelas pada semester itu sudah final. Ditolak 409 `component_not_in_semester` ' +
          'bila konfigurasi nilai semester itu sudah dibekukan dan komponennya tidak ada di salinan beku (mis. komponen yang ' +
          'dibuat sesudah pembekuan); semester yang belum beku menerima komponen apa pun milik sekolah. Tanda opsional: `purpose` ' +
          '`initial` (asesmen awal) hanya pada komponen formatif (400 `initial_requires_formative`), `summativeScope` hanya pada ' +
          'komponen sumatif (400 `scope_requires_summative`), `technique` dari daftar teknik. Penilaian pada komponen formatif ' +
          'tidak masuk nilai akhir; respons membawa `category` turunan dari komponennya. `objectiveIds` opsional mengaitkan ' +
          'penilaian ke tujuan pembelajaran (TP): maksimal 20 (400 `too_many_objectives`), milik mapel yang sama (400 ' +
          '`objective_subject_mismatch`), aktif (400 `objective_inactive`); satu skor berlaku untuk semua TP itu. ' +
          '`alsoClassIds` (opsional, maksimal 11; 400 `too_many_twins`/`invalid_twin_classes`) membuat penilaian kembar serentak ' +
          'untuk rombel lain (mapel pilihan satu guru banyak rombel): dalam SATU transaksi (semua atau tidak sama sekali) tiap rombel ' +
          'melewati pemeriksaan yang sama dengan pembuatan tunggal (izin `grade:input` dan pengampu PER rombel, 403; `report_final`; ' +
          'komponen; tanda; TP; tahun ajaran, 400 `invalid_reference`), dan rombel tanpa satu pun pengambil mapel itu ditolak 400 ' +
          '`twin_class_no_takers`. Tiap rombel mendapat `assessment` biasa (skor, KKM, rapor tetap per rombel) dengan `twinKey` ' +
          'sama; respons 201 = penilaian rombel utama + `twins` (rombel tambahan). Tanpa `alsoClassIds` perilaku persis seperti biasa.',
        headers: schoolHeader,
        body: assessmentBody,
        response: {
          201: assessmentSchema.extend({
            twins: z
              .array(z.object({ id: z.uuid(), classId: z.uuid(), className: z.string() }))
              .optional()
              .describe(
                'Penilaian kembar di rombel tambahan (urut `alsoClassIds`); ada hanya bila `alsoClassIds` dikirim.',
              ),
          }),
          400: errorSchema,
          409: errorSchema,
          ...guarded,
        },
      },
    },
    async (request, reply) => {
      const ctx = request.ctx as TenantContext;
      const { objectiveIds, alsoClassIds = [], ...b } = request.body;
      const twinErr = validateTwinClassIds(b.classId, alsoClassIds);
      if (twinErr) throw new HttpError(400, twinErr.code, twinErr.message);
      // Satu transaksi: semua rombel berhasil atau tidak ada yang dibuat. Tiap rombel memakai pemeriksaan pembuatan tunggal.
      const twinKey = alsoClassIds.length > 0 ? randomUUID() : null;
      const created = await tenant(request, async (tx) => {
        const ids: string[] = [];
        for (const classId of [b.classId, ...alsoClassIds]) {
          const refs = { ...b, classId };
          await requireRefs(tx, refs);
          if (!(await canInputPair(tx, ctx, classId, b.subjectId))) throw notAllowed();
          await assertClassReportNotFinal(tx, b.semesterId, classId);
          await assertComponentInSemester(tx, b.semesterId, b.componentId);
          await assertTags(tx, b.semesterId, b.componentId, b);
          const links = await assertObjectivesForSubject(tx, b.subjectId, objectiveIds ?? []);
          if (twinKey) {
            const { rows } = await subjectRosterOf(tx, classId, b.subjectId, b.semesterId);
            if (rows.length === 0) {
              throw new HttpError(
                400,
                'twin_class_no_takers',
                'Ada rombel yang tidak punya murid pengambil mata pelajaran ini.',
              );
            }
          }
          // Pengampu bersama yang membuat: penilaian atas namanya (siapa menilai apa). Selain itu guru utama pasangan itu bila ada; selain itu pembuatnya bila ia guru.
          const meId = await myTeacherId(tx, ctx);
          const [asCo] = meId
            ? await tx
                .select({ id: teachingAssignmentCoTeacher.id })
                .from(teachingAssignmentCoTeacher)
                .where(
                  and(
                    eq(teachingAssignmentCoTeacher.classId, classId),
                    eq(teachingAssignmentCoTeacher.subjectId, b.subjectId),
                    eq(teachingAssignmentCoTeacher.teacherId, meId),
                  ),
                )
            : [];
          const [assigned] = await tx
            .select({ teacherId: teachingAssignment.teacherId })
            .from(teachingAssignment)
            .where(
              and(eq(teachingAssignment.classId, classId), eq(teachingAssignment.subjectId, b.subjectId)),
            );
          const teacherId = asCo ? meId : (assigned?.teacherId ?? meId);
          const [row] = await tx
            .insert(assessment)
            .values({ schoolId: ctx.schoolId, ...refs, teacherId, ...(twinKey ? { twinKey } : {}) })
            .returning({ id: assessment.id });
          await replaceAssessmentObjectives(tx, ctx.schoolId, row!.id, links);
          await audit(tx, ctx, 'assessment.create', 'assessment', row!.id, {
            title: b.title,
            classId,
            subjectId: b.subjectId,
            ...(links.length > 0 ? { objectiveIds: links } : {}),
            ...(b.purpose ? { purpose: b.purpose } : {}),
            ...(b.summativeScope ? { summativeScope: b.summativeScope } : {}),
            ...(b.technique ? { technique: b.technique } : {}),
            ...(b.partLabel ? { partLabel: b.partLabel } : {}),
            ...(twinKey ? { twinCount: alsoClassIds.length + 1 } : {}),
          });
          ids.push(row!.id);
        }
        const view = (await assessmentViews(tx, ctx, { id: ids[0]! }))[0]!;
        if (ids.length === 1) return view;
        const names = await tx
          .select({ id: classRoom.id, name: classRoom.name })
          .from(classRoom)
          .where(inArray(classRoom.id, alsoClassIds));
        return {
          ...view,
          twins: ids.slice(1).map((id, n) => ({
            id,
            classId: alsoClassIds[n]!,
            className: names.find((c) => c.id === alsoClassIds[n])?.name ?? '',
          })),
        };
      });
      return reply.code(201).send(created);
    },
  );

  app.put(
    '/v1/assessments/:id',
    {
      onRequest: inputGate,
      schema: {
        tags: tag,
        summary: 'Ubah penilaian',
        description:
          'Izin: `grade:input`, dan pemegang `grade:configure` atau guru pengampu kelas+mapel penilaian itu (selain ' +
          'itu 403). Yang bisa diubah: komponen, judul, tanggal, skor maksimum, dan tanda (`purpose`, `summativeScope`, `technique`; ' +
          'dihilangkan = tetap, null = kosongkan; tanda diperiksa terhadap kategori komponen: 400 `initial_requires_formative`, ' +
          '`scope_requires_summative`). Skor maksimum tidak boleh di bawah ' +
          'skor yang sudah diisi (409 `score_exceeds_max`). Komponen harus milik sekolah ini (400 `invalid_reference`). ' +
          'Ditolak 409 `report_final` bila rapor kelas pada semester itu sudah final, atau 409 `assessment_locked` bila nilainya ' +
          'dikunci. Mengganti komponen ditolak 409 ' +
          '`component_not_in_semester` bila semester itu beku dan komponen baru tidak ada di salinan beku (komponen yang tidak ' +
          'diganti tidak diperiksa ulang). `objectiveIds` (TP yang dikaitkan): dihilangkan = tetap, larik = ganti himpunan ' +
          '(aturan dan galat sama dengan membuat penilaian; TP yang sudah terkait boleh tetap walau sudah nonaktif). ' +
          '`applyToTwins` (bawaan false) menyebarkan perubahan yang sama ke semua penilaian kembar (grup `twinKey`); tiap kembar ' +
          'diperiksa dengan aturan yang sama (izin dan pengampu rombelnya, `report_final`, komponen, skor maksimum, tanda, TP). Bila ' +
          'ada kembar yang diblokir, SELURUHNYA ditolak (tidak ada yang berubah) 409 `twin_blocked` dengan `error.blocked` ' +
          '(`classId`, `className`, `reason`); ubah satu per satu tanpa `applyToTwins`. Menghapus penilaian tidak pernah menyebar ke kembar.',
        headers: schoolHeader,
        params: idParams,
        body: assessmentUpdateBody,
        response: {
          200: assessmentSchema,
          400: errorSchema,
          404: errorSchema,
          409: twinBlockedSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { objectiveIds, applyToTwins, ...b } = request.body;
      return tenant(request, async (tx) => {
        const first = await loadAssessment(tx, request.params.id);
        // Satu penilaian: semua pemeriksaan lalu tulis. Galat penilaian yang dituju dilempar apa adanya; galat kembar dikumpulkan.
        const applyOne = async (current: typeof first, via?: string) => {
          if (!(await canInputPair(tx, ctx, current.classId, current.subjectId))) throw notAllowed();
          await assertClassReportNotFinal(tx, current.semesterId, current.classId);
          assertUnlocked(current);
          await requireComponent(tx, b.componentId);
          const links =
            objectiveIds === undefined
              ? undefined
              : await assertObjectivesForSubject(tx, current.subjectId, objectiveIds, {
                  keep: await linkedObjectiveIds(tx, current.id),
                });
          if (b.componentId !== current.componentId) {
            await assertComponentInSemester(tx, current.semesterId, b.componentId);
          }
          // Tanda efektif = yang dikirim, atau yang sekarang bila dihilangkan (null mengosongkan).
          await assertTags(tx, current.semesterId, b.componentId, {
            purpose: b.purpose === undefined ? current.purpose : b.purpose,
            summativeScope: b.summativeScope === undefined ? current.summativeScope : b.summativeScope,
          });
          const [over] = await tx
            .select({ n: count() })
            .from(score)
            .where(and(eq(score.assessmentId, current.id), sql`${score.value} > ${b.maxScore}`));
          if ((over?.n ?? 0) > 0) {
            throw new HttpError(
              409,
              'score_exceeds_max',
              'Ada skor yang lebih besar dari skor maksimum baru.',
            );
          }
          await tx.update(assessment).set(b).where(eq(assessment.id, current.id));
          if (links) await replaceAssessmentObjectives(tx, ctx.schoolId, current.id, links);
          await audit(tx, ctx, 'assessment.update', 'assessment', current.id, {
            title: b.title,
            ...(links ? { objectiveIds: links } : {}),
            ...(b.purpose !== undefined ? { purpose: b.purpose } : {}),
            ...(b.summativeScope !== undefined ? { summativeScope: b.summativeScope } : {}),
            ...(b.technique !== undefined ? { technique: b.technique } : {}),
            ...(b.partLabel !== undefined ? { partLabel: b.partLabel } : {}),
            ...(via ? { viaTwin: via } : {}),
          });
        };
        await applyOne(first);
        if (applyToTwins && first.twinKey) {
          const twins = await tx
            .select()
            .from(assessment)
            .where(and(eq(assessment.twinKey, first.twinKey), ne(assessment.id, first.id)));
          const blocked: { classId: string; className: string; reason: string }[] = [];
          for (const t of twins) {
            try {
              await applyOne(t, first.id);
            } catch (e) {
              if (!(e instanceof HttpError)) throw e;
              const [c] = await tx
                .select({ name: classRoom.name })
                .from(classRoom)
                .where(eq(classRoom.id, t.classId));
              blocked.push({
                classId: t.classId,
                className: c?.name ?? '',
                reason: e.code === 'forbidden' ? 'not_assignee' : e.code,
              });
            }
          }
          if (blocked.length > 0) {
            // Melempar membatalkan transaksi: penilaian utama dan kembar yang sudah lolos ikut dibatalkan (semua atau tidak).
            const err = new HttpError(
              409,
              'twin_blocked',
              `Perubahan serentak ditolak: ${blocked.map((x) => x.className).join(', ')} tidak bisa diubah. Ubah satu per satu tanpa "terapkan ke semua kembar".`,
            );
            err.details = { blocked };
            throw err;
          }
        }
        return (await assessmentViews(tx, ctx, { id: first.id }))[0]!;
      });
    },
  );

  app.delete(
    '/v1/assessments/:id',
    {
      onRequest: inputGate,
      schema: {
        tags: tag,
        summary: 'Hapus penilaian',
        description:
          'Izin: `grade:input`, dan pemegang `grade:configure` atau guru pengampu kelas+mapel penilaian itu (selain ' +
          'itu 403). Seluruh skor, percobaan remedial, dan kaitan TP penilaian itu ikut terhapus. Ditolak 409 `report_final` bila rapor kelas pada ' +
          'semester itu sudah final, atau 409 `assessment_locked` bila nilainya dikunci. Tidak menyebar: penilaian kembar di rombel lain tidak ikut terhapus (grup menyusut).',
        headers: schoolHeader,
        params: idParams,
        response: { 200: ok, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const current = await loadAssessment(tx, request.params.id);
        if (!(await canInputPair(tx, ctx, current.classId, current.subjectId))) throw notAllowed();
        await assertClassReportNotFinal(tx, current.semesterId, current.classId);
        assertUnlocked(current);
        await tx.delete(score).where(eq(score.assessmentId, current.id));
        // Percobaan remedial ikut terhapus secara eksplisit (FK NO ACTION hanya jaring pengaman); jumlahnya masuk audit.
        const removedAttempts = await tx
          .delete(scoreRemedialAttempt)
          .where(eq(scoreRemedialAttempt.assessmentId, current.id))
          .returning({ id: scoreRemedialAttempt.id });
        // Kaitan TP hanya tautan: ikut terhapus bersama penilaian (FK juga CASCADE).
        await tx.delete(assessmentObjective).where(eq(assessmentObjective.assessmentId, current.id));
        await tx.delete(assessment).where(eq(assessment.id, current.id));
        await audit(tx, ctx, 'assessment.delete', 'assessment', current.id, {
          title: current.title,
          ...(removedAttempts.length > 0 ? { remedialAttempts: removedAttempts.length } : {}),
        });
        return { ok: true as const };
      });
    },
  );

  /* ---------- Kunci nilai ---------- */

  app.post(
    '/v1/assessments/:id/lock',
    {
      onRequest: inputGate,
      schema: {
        tags: tag,
        summary: 'Kunci (finalisasi) nilai penilaian',
        description:
          'Izin: `grade:input`, dan pemegang `grade:configure` atau guru pengampu kelas+mapel (selain itu 403). Selama terkunci, ' +
          'menyimpan skor, mengubah atau menghapus penilaian, dan mendorong ulang hasil ujian ke penilaian itu ditolak 409 ' +
          '`assessment_locked`. Mengunci penilaian yang sudah terkunci tidak mengubah apa pun.',
        headers: schoolHeader,
        params: idParams,
        response: { 200: assessmentSchema, 404: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const current = await loadAssessment(tx, request.params.id);
        if (!(await canInputPair(tx, ctx, current.classId, current.subjectId))) throw notAllowed();
        if (!current.lockedAt) {
          await tx
            .update(assessment)
            .set({ lockedAt: new Date(), lockedBy: ctx.userId })
            .where(eq(assessment.id, current.id));
          await audit(tx, ctx, 'assessment.lock', 'assessment', current.id, { title: current.title });
        }
        return (await assessmentViews(tx, ctx, { id: current.id }))[0]!;
      });
    },
  );

  app.post(
    '/v1/assessments/:id/unlock',
    {
      onRequest: inputGate,
      schema: {
        tags: tag,
        summary: 'Buka kunci nilai penilaian',
        description:
          'Izin: `grade:input` dan pengampu, sama dengan mengunci. Wajib `password` akun pengguna yang sedang masuk; salah atau akun tanpa ' +
          'password: 400 `invalid_password` (kunci tetap). Membuka penilaian yang tidak terkunci tidak mengubah apa pun.',
        headers: schoolHeader,
        params: idParams,
        body: z.object({ password: z.string().min(1).max(200) }),
        response: { 200: assessmentSchema, 400: errorSchema, 404: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const valid = await request.server.auth.api
        .verifyPassword({
          body: { password: request.body.password },
          headers: fromNodeHeaders(request.headers),
        })
        .then(
          () => true,
          () => false,
        );
      return tenant(request, async (tx) => {
        const current = await loadAssessment(tx, request.params.id);
        if (!(await canInputPair(tx, ctx, current.classId, current.subjectId))) throw notAllowed();
        if (!valid) throw new HttpError(400, 'invalid_password', 'Password salah.');
        if (current.lockedAt) {
          await tx
            .update(assessment)
            .set({ lockedAt: null, lockedBy: null })
            .where(eq(assessment.id, current.id));
          await audit(tx, ctx, 'assessment.unlock', 'assessment', current.id, { title: current.title });
        }
        return (await assessmentViews(tx, ctx, { id: current.id }))[0]!;
      });
    },
  );

  /* ---------- Skor ---------- */

  app.get(
    '/v1/assessments/:id/scores',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Skor satu penilaian',
        description:
          'Izin: `grade:read`; modul `grades`. Roster murid aktif dan lulusan kelas penilaian (urut nama) dengan skor ' +
          '(`value` null bila belum diisi). Bila rombel menandai mapel ini hanya diikuti murid yang memilih, roster hanya ' +
          'murid yang mengambil mapel itu pada semester penilaian (skor murid lain tidak dihapus tetapi tidak tampil). ' +
          'Pengguna selain pemegang configure/kepala sekolah/kurikulum hanya boleh ' +
          'untuk kelas+mapel yang ia ampu (403). `canInput` menandai hak mengisi.',
        headers: schoolHeader,
        params: idParams,
        response: {
          200: z.object({
            assessment: assessmentSchema,
            canInput: z.boolean(),
            students: z.array(
              z.object({
                studentId: z.uuid(),
                name: z.string(),
                nis: z.string().nullable(),
                value: z.number().nullable(),
                note: z.string().nullable(),
              }),
            ),
          }),
          404: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const current = await loadAssessment(tx, request.params.id);
        if (!(await canReadPair(tx, ctx, current.classId, current.subjectId))) throw notAllowed();
        const view = (await assessmentViews(tx, ctx, { id: current.id }))[0]!;
        const { rows } = await subjectRosterOf(tx, current.classId, current.subjectId, current.semesterId, {
          historical: true,
        });
        const scores = await tx.select().from(score).where(eq(score.assessmentId, current.id));
        return {
          assessment: view,
          canInput: view.canInput,
          students: rows.map((s) => {
            const sc = scores.find((x) => x.studentId === s.id);
            return {
              studentId: s.id,
              name: s.name,
              nis: s.nis,
              value: sc?.value ?? null,
              note: sc?.note ?? null,
            };
          }),
        };
      });
    },
  );

  app.put(
    '/v1/assessments/:id/scores',
    {
      onRequest: inputGate,
      schema: {
        tags: tag,
        summary: 'Simpan skor',
        description:
          'Izin: `grade:input`, dan pemegang `grade:configure` atau guru pengampu kelas+mapel (selain itu 403). ' +
          '`value` 0..skor maksimum penilaian (400 `invalid_score`) atau null untuk mengosongkan; murid harus anggota ' +
          'aktif kelas (400 `invalid_reference`) dan, bila rombel menandai mapel ini hanya diikuti murid yang memilih, harus ' +
          'mengambil mapel itu pada semester penilaian (400 `student_not_taking_subject`; tanpa penanda tidak pernah terjadi). ' +
          'Mengirim ulang murid yang sama menimpa skor sebelumnya. Ditolak 409 `assessment_locked` bila nilai penilaian dikunci.',
        headers: schoolHeader,
        params: idParams,
        body: z.object({
          records: z
            .array(
              z.object({
                studentId: z.uuid(),
                value: z.number().min(0).max(1000).nullable(),
                note: z.string().trim().max(200).nullable().default(null),
              }),
            )
            .min(1)
            .max(500),
        }),
        response: {
          200: z.object({ saved: z.number().int() }),
          400: errorSchema,
          404: errorSchema,
          409: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const current = await loadAssessment(tx, request.params.id);
        if (!(await canInputPair(tx, ctx, current.classId, current.subjectId))) throw notAllowed();
        await assertClassReportNotFinal(tx, current.semesterId, current.classId);
        assertUnlocked(current);
        const { rows } = await rosterOf(tx, current.classId);
        const allowed = new Set(rows.map((s) => s.id));
        // Siswa yang dikirim dua kali: yang terakhir berlaku.
        const records = [...new Map(request.body.records.map((r) => [r.studentId, r])).values()];
        if (records.some((r) => !allowed.has(r.studentId))) {
          throw invalidRef('Ada murid yang bukan anggota aktif kelas penilaian ini.');
        }
        await assertStudentsTakeSubject(tx, {
          classId: current.classId,
          semesterId: current.semesterId,
          subjectId: current.subjectId,
          studentIds: records.map((r) => r.studentId),
        });
        if (records.some((r) => r.value !== null && r.value > current.maxScore)) {
          throw new HttpError(400, 'invalid_score', `Skor harus antara 0 dan ${current.maxScore}.`);
        }
        for (const r of records) {
          await tx
            .insert(score)
            .values({
              schoolId: ctx.schoolId,
              assessmentId: current.id,
              studentId: r.studentId,
              value: r.value,
              note: r.note,
              updatedBy: ctx.userId,
            })
            .onConflictDoUpdate({
              target: [score.assessmentId, score.studentId],
              set: { value: r.value, note: r.note, updatedBy: ctx.userId, updatedAt: new Date() },
            });
        }
        await audit(tx, ctx, 'score.save', 'assessment', current.id, { count: records.length });
        return { saved: records.length };
      });
    },
  );

  /* ---------- Rekap ---------- */

  app.get(
    '/v1/grading/recap',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Rekap nilai kelas dan mapel',
        description:
          'Izin: `grade:read`; modul `grades`. Per murid aktif dan lulusan: rata-rata persen tiap komponen, nilai akhir ' +
          '(rata-rata tertimbang; bobot dinormalisasi atas komponen yang punya skor), predikat, dan `belowKkm`. ' +
          'Komponen formatif (atau yang dikeluarkan dari nilai akhir) tetap tampil di `components`/`perComponent` (ditandai ' +
          '`category`/`includeInFinal`) dan ringkasannya di `formative` per murid, tetapi TIDAK memengaruhi nilai akhir, predikat, ' +
          '`belowKkm`, atau `stats`. ' +
          '`belowKkm` dan `belowKkmCount` memakai KKM efektif mapel (`kkm`, dari KKTP bila ada, selain itu `settings.kkm`). ' +
          '`stats` merangkum murid yang sudah punya nilai akhir. Semester/kelas/mapel harus milik sekolah ini ' +
          '(400 `invalid_reference`); pengguna selain pemegang configure/kepala sekolah/kurikulum hanya untuk ' +
          'kelas+mapel yang ia ampu (403). Murid yang rapornya FINAL pada kelas ini memakai angka snapshot rapor ' +
          '(`final`, `predicate`, `belowKkm`; `kkm` mapel dari snapshot) dan diberi `source: report`; `source` di tingkat ' +
          'atas muncul bila ada yang demikian. Murid tanpa rapor final dihitung dari konfigurasi efektif semester ' +
          '(salinan beku bila ada). Tanpa rapor final, respons tidak membawa `source`. ' +
          'Nilai akhir memakai nilai EFEKTIF remedial menurut kebijakan sekolah (`remedialPolicy`, ada hanya bila bukan ' +
          '`record_only`); `remedial` per murid (`attempts`, `effectiveSource`) ada hanya bila murid punya percobaan remedial. ' +
          'Skor asli tidak pernah ditimpa; angka rapor final tetap dari snapshot. Bila rombel menandai mapel ini hanya ' +
          'diikuti murid yang memilih, `students` dan `stats` hanya memuat murid yang mengambilnya pada semester itu.',
        headers: schoolHeader,
        querystring: scopeQuery,
        response: {
          200: z.object({
            settings: settingsSchema,
            kkm: z
              .number()
              .optional()
              .describe('KKM efektif mapel ini (KKTP kelas/tingkat, jatuh ke KKM sekolah), desimal'),
            components: z.array(
              z.object({
                id: z.uuid(),
                name: z.string(),
                weight: z.number().int(),
                category: formativeMark,
                includeInFinal: notInFinalMark,
              }),
            ),
            source: reportSource,
            remedialPolicy: remedialPolicySchema
              .optional()
              .describe('Kebijakan remedial sekolah pada semester ini; ada hanya bila bukan `record_only`'),
            students: z.array(
              z.object({
                studentId: z.uuid(),
                name: z.string(),
                nis: z.string().nullable(),
                perComponent: z.array(z.object({ componentId: z.uuid(), average: z.number().nullable() })),
                formative: formativeSummary,
                remedial: remedialMarkSchema,
                final: z.number().nullable(),
                predicate: predicateEnum.nullable(),
                belowKkm: z.boolean(),
                source: reportSource,
              }),
            ),
            stats: z.object({
              average: z.number().nullable(),
              min: z.number().nullable(),
              max: z.number().nullable(),
              belowKkmCount: z.number().int(),
              filled: z.number().int().describe('Jumlah murid yang sudah punya nilai akhir'),
            }),
          }),
          400: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { semesterId, classId, subjectId } = request.query;
      return tenant(request, async (tx) => {
        const [sem] = await tx.select({ id: semester.id }).from(semester).where(eq(semester.id, semesterId));
        if (!sem) throw invalidRef('Semester tidak ditemukan.');
        const [sub] = await tx.select({ id: subject.id }).from(subject).where(eq(subject.id, subjectId));
        if (!sub) throw invalidRef('Mata pelajaran tidak ditemukan.');
        const [cls] = await tx.select({ id: classRoom.id }).from(classRoom).where(eq(classRoom.id, classId));
        if (!cls) throw invalidRef('Kelas tidak ditemukan.');
        if (!(await canReadPair(tx, ctx, classId, subjectId))) throw notAllowed();

        const cfg = await loadGradingConfig(tx, semesterId);
        const { settings, components } = cfg;
        // Hanya murid yang mengambil mapel ini (3B.2); tanpa penanda partisipasi = seluruh roster historis.
        const { rows } = await subjectRosterOf(tx, classId, subjectId, semesterId, { historical: true });
        const grades = await computeGrades(tx, {
          semesterId,
          classId,
          subjectIds: [subjectId],
          studentIds: rows.map((s) => s.id),
          components,
          settings,
          // Nilai efektif remedial menurut kebijakan semester; penanda percobaan juga di bawah `record_only`.
          remedial: await remedialContextFor(tx, cfg, { classId, subjectIds: [subjectId], markers: true }),
          predicates: await predicateContextFor(tx, cfg, { classId, subjectIds: [subjectId] }),
        });
        const bySubject = grades.get(subjectId)!;
        const liveKkm = (await kkmResolverForClass(tx, cfg, { classId, subjectIds: [subjectId] }))(subjectId);
        // Tumpangan snapshot (I3): siswa dengan rapor final pada kelas ini memakai angka terbit.
        const snapshots = await finalSubjectRows(tx, semesterId, classId);
        let reportKkm = null as number | null;
        const students = rows.map((s) => {
          const g = bySubject.get(s.id)!;
          const snap = snapshots.get(s.id)?.find((r) => r.subjectId === subjectId);
          if (snap) {
            reportKkm ??= snap.kkm;
            return {
              studentId: s.id,
              name: s.name,
              nis: s.nis,
              perComponent: g.perComponent,
              ...(g.formative ? { formative: g.formative } : {}),
              ...(g.remedial ? { remedial: g.remedial } : {}),
              final: snap.final,
              predicate: snap.predicate,
              belowKkm: snap.belowKkm,
              source: 'report' as const,
            };
          }
          return {
            studentId: s.id,
            name: s.name,
            nis: s.nis,
            perComponent: g.perComponent,
            ...(g.formative ? { formative: g.formative } : {}),
            ...(g.remedial ? { remedial: g.remedial } : {}),
            final: g.final,
            predicate: g.predicate,
            belowKkm: g.final !== null && g.final < liveKkm,
          };
        });
        const kkm = reportKkm ?? liveKkm;
        const policy = await cfg.remedialPolicy(tx);
        const finals = students.flatMap((s) => (s.final === null ? [] : [s.final]));
        return {
          settings,
          kkm,
          ...(reportKkm !== null ? { source: 'report' as const } : {}),
          ...(policy !== 'record_only' ? { remedialPolicy: policy } : {}),
          components: components.map((c) => ({
            id: c.id,
            name: c.name,
            weight: c.weight,
            ...categoryMarks(c),
          })),
          students,
          stats: {
            average: finals.length ? round2(finals.reduce((a, b) => a + b, 0) / finals.length) : null,
            min: finals.length ? Math.min(...finals) : null,
            max: finals.length ? Math.max(...finals) : null,
            belowKkmCount: students.filter((s) => s.belowKkm).length,
            filled: finals.length,
          },
        };
      });
    },
  );

  app.get(
    '/v1/grading/recap/class',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Rekap nilai satu kelas (leger)',
        description:
          'Izin: `grade:read`; modul `grades`. Matriks mapel x murid berisi nilai akhir dan predikat, bahan rapor dan ' +
          'leger. Mapel yang ditampilkan: yang diampu di kelas itu atau yang sudah punya penilaian pada semester itu. ' +
          'Hanya pemegang `grade:configure`, kepala sekolah, kurikulum, atau guru yang mengajar di kelas itu (selain ' +
          'itu 403). Semester/kelas harus milik sekolah ini (400 `invalid_reference`). Murid yang rapornya FINAL pada ' +
          'kelas ini memakai `final` dan `predicate` dari snapshot rapor dan diberi `source: report` (mapel yang tidak ada ' +
          'di snapshot murid itu dihitung dari konfigurasi efektif); `source` di tingkat atas muncul bila ada yang demikian. ' +
          'Umpan balik formatif per sel ada di `formative` (hanya bila ada), terpisah dari `final` dan `predicate`. ' +
          'Sel mapel yang tidak diambil murid itu (hanya bila rombel menandai mapelnya berdasarkan pilihan) membawa ' +
          '`notTaken: true` dengan `final` dan `predicate` null; kunci itu absen untuk sekolah tanpa mapel pilihan.',
        headers: schoolHeader,
        querystring: z.object({ semesterId: z.uuid(), classId: z.uuid() }),
        response: {
          200: z.object({
            subjects: z.array(z.object({ id: z.uuid(), name: z.string() })),
            source: reportSource,
            students: z.array(
              z.object({
                studentId: z.uuid(),
                name: z.string(),
                nis: z.string().nullable(),
                source: reportSource,
                grades: z.array(
                  z.object({
                    subjectId: z.uuid(),
                    final: z.number().nullable(),
                    predicate: predicateEnum.nullable(),
                    formative: formativeSummary,
                    notTaken: z
                      .literal(true)
                      .optional()
                      .describe('Murid tidak mengambil mapel ini (mapel pilihan)'),
                  }),
                ),
              }),
            ),
          }),
          400: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { semesterId, classId } = request.query;
      return tenant(request, async (tx) => {
        const [sem] = await tx.select({ id: semester.id }).from(semester).where(eq(semester.id, semesterId));
        if (!sem) throw invalidRef('Semester tidak ditemukan.');
        const [cls] = await tx
          .select({
            id: classRoom.id,
            academicYearId: classRoom.academicYearId,
            level: classRoom.level,
            programId: classRoom.programId,
          })
          .from(classRoom)
          .where(eq(classRoom.id, classId));
        if (!cls) throw invalidRef('Kelas tidak ditemukan.');
        if (!isWide(ctx) && !(await myAssignments(tx, ctx)).some((a) => a.classId === classId)) {
          throw notAllowed();
        }

        const taught = await tx
          .select({ subjectId: teachingAssignment.subjectId })
          .from(teachingAssignment)
          .where(eq(teachingAssignment.classId, classId));
        const assessed = await tx
          .selectDistinct({ subjectId: assessment.subjectId })
          .from(assessment)
          .where(and(eq(assessment.semesterId, semesterId), eq(assessment.classId, classId)));
        const subjectIds = [...new Set([...taught, ...assessed].map((s) => s.subjectId))];
        const rawSubjects = subjectIds.length
          ? await tx
              .select({ id: subject.id, name: subject.name })
              .from(subject)
              .where(inArray(subject.id, subjectIds))
              .orderBy(asc(subject.sortOrder), asc(subject.name))
          : [];

        const cfg = await loadGradingConfig(tx, semesterId);
        const { settings, components } = cfg;
        const { rows } = await historicalRosterOf(tx, classId);
        const takers = await takersOf(tx, { classId, semesterId, subjectIds: rawSubjects.map((s) => s.id) });
        const rawGrades = await computeGrades(tx, {
          semesterId,
          classId,
          subjectIds: rawSubjects.map((s) => s.id),
          studentIds: rows.map((s) => s.id),
          components,
          settings,
          takers,
          remedial: await remedialContextFor(tx, cfg, { classId, subjectIds: rawSubjects.map((s) => s.id) }),
          predicates: await predicateContextFor(tx, cfg, {
            classId,
            subjectIds: rawSubjects.map((s) => s.id),
          }),
        });
        // Mapel gabungan rapor: satu kolom per label, sama dengan rapor dan leger.
        const { subjects, grades } = applyReportGroups(await loadReportGroups(tx, cls), {
          subjects: rawSubjects,
          grades: rawGrades,
          takers,
          studentIds: rows.map((s) => s.id),
          kkmOf: () => settings.kkm,
          settings,
        });
        const snapshots = await finalSubjectRows(tx, semesterId, classId);
        const students = rows.map((s) => {
          const snapRows = snapshots.get(s.id);
          let fromReport = false;
          const cells = subjects.map((sub) => {
            const snap = snapRows?.find((r) => r.subjectId === sub.id);
            if (snap) {
              fromReport = true;
              const f = grades.get(sub.id)?.get(s.id)?.formative;
              return {
                subjectId: sub.id,
                final: snap.final,
                predicate: snap.predicate,
                ...(f ? { formative: f } : {}),
              };
            }
            const g = grades.get(sub.id)?.get(s.id);
            if (!g) return { subjectId: sub.id, final: null, predicate: null, notTaken: true as const };
            return {
              subjectId: sub.id,
              final: g.final,
              predicate: g.predicate,
              ...(g.formative ? { formative: g.formative } : {}),
            };
          });
          return {
            studentId: s.id,
            name: s.name,
            nis: s.nis,
            ...(fromReport ? { source: 'report' as const } : {}),
            grades: cells,
          };
        });
        return {
          subjects,
          ...(students.some((s) => s.source === 'report') ? { source: 'report' as const } : {}),
          students,
        };
      });
    },
  );

  /* ---------- Kaitan penilaian <-> TP dan ketercapaian TP (tahap 3.3) ---------- */

  app.put(
    '/v1/assessments/:id/objectives',
    {
      onRequest: inputGate,
      schema: {
        tags: tag,
        summary: 'Ganti tujuan pembelajaran (TP) yang dikaitkan ke penilaian',
        description:
          'Izin: `grade:input`, dan pemegang `grade:configure` atau guru pengampu kelas+mapel penilaian itu (selain itu 403); ' +
          'modul `grades`. Mengganti seluruh himpunan TP penilaian (larik kosong = lepas semua). Satu skor penilaian berlaku untuk ' +
          'semua TP yang dikaitkan. Maksimal 20 TP (400 `too_many_objectives`); setiap TP harus ada di sekolah ini (400 ' +
          '`invalid_reference`), milik mapel penilaian (400 `objective_subject_mismatch`), dan aktif (400 `objective_inactive`; ' +
          'TP yang sudah terkait boleh tetap walau kemudian dinonaktifkan atau diganti versi baru). Berlaku juga untuk penilaian ' +
          'hasil ujian CBT; dorong ulang nilai ujian mempertahankan kaitan. Ditolak 409 `report_final` bila rapor kelas pada ' +
          'semester itu sudah final. Diaudit (`assessment.objectives`).',
        headers: schoolHeader,
        params: idParams,
        body: objectiveIdsBody,
        response: { 200: assessmentSchema, 400: errorSchema, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const current = await loadAssessment(tx, request.params.id);
        if (!(await canInputPair(tx, ctx, current.classId, current.subjectId))) throw notAllowed();
        await assertClassReportNotFinal(tx, current.semesterId, current.classId);
        const links = await assertObjectivesForSubject(tx, current.subjectId, request.body.objectiveIds, {
          keep: await linkedObjectiveIds(tx, current.id),
        });
        const changed = await replaceAssessmentObjectives(tx, ctx.schoolId, current.id, links);
        await audit(tx, ctx, 'assessment.objectives', 'assessment', current.id, {
          objectiveIds: links,
          ...changed,
        });
        return (await assessmentViews(tx, ctx, { id: current.id }))[0]!;
      });
    },
  );

  const objectiveCellSchema = z.object({
    objectiveId: z.uuid(),
    percent: z
      .number()
      .nullable()
      .describe(
        'Persen agregat penilaian sumatif yang dikaitkan (aturan `aggregation`); null = belum ada skor',
      ),
    achieved: z
      .boolean()
      .nullable()
      .describe(
        'Tercapai atau belum; null = belum dapat ditentukan (tanpa skor dan tanpa keputusan guru, atau deskriptor tanpa rentang)',
      ),
    levelLabel: z.string().nullable().describe('Label level kriteria yang memuat persen, atau pilihan guru'),
    source: z
      .enum(['computed', 'override'])
      .nullable()
      .describe(
        '`override` = keputusan guru menimpa status; `computed` = dari skor; null = belum ada keduanya',
      ),
    scope: z
      .enum(OBJECTIVE_STATUS_SCOPES)
      .nullable()
      .describe(
        'Asal ambang: kriteria per TP (`objective_level_program`, `objective_level`, `objective_program`, `objective`), KKM mapel ' +
          '(`subject_kkm`), atau KKM sekolah (`school_kkm`); null bila belum ada skor',
      ),
    threshold: z.number().nullable().describe('Ambang terkecil yang dianggap tercapai'),
    scoredCount: z
      .number()
      .int()
      .describe('Jumlah penilaian sumatif terkait yang sudah punya skor murid ini'),
    note: z.string().nullable().describe('Alasan/catatan guru pada keputusan'),
    formative: z
      .object({ average: z.number(), count: z.number().int() })
      .optional()
      .describe(
        'Kemajuan dari penilaian formatif terkait, TERPISAH: tidak dipakai untuk status ketercapaian rapor. Ada hanya bila ada skor.',
      ),
  });

  app.get(
    '/v1/grading/objective-achievement',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Matriks ketercapaian tujuan pembelajaran (TP) per murid',
        description:
          'Izin: `grade:read`; modul `grades`. Matriks murid x TP untuk satu kelas, mapel, dan semester. Pengguna selain pemegang ' +
          'configure/kepala sekolah/kurikulum hanya untuk kelas+mapel yang ia ampu (403). Ketercapaian DIHITUNG saat dibaca: skor ' +
          'penilaian SUMATIF (komponen yang ikut nilai akhir, bukan asesmen awal) yang dikaitkan ke TP, diagregasi menurut ' +
          '`aggregation` (`mean`, `latest`, `max`; salinan beku semester bila ada), lalu dibandingkan dengan ambang bertingkat: ' +
          'kriteria per TP (KKTP ber-`objectiveId`; jenjang tingkat+program, tingkat, program, TP saja) -> KKM mapel -> KKM sekolah ' +
          '(`scope` per sel). Keputusan guru (`PUT` yang sama) menang (`source` `override`). Penilaian formatif tidak dihitung; ' +
          'ringkasannya ada di `formative` per sel sebagai kemajuan. `objectives` memuat TP yang dikaitkan ke penilaian atau yang ' +
          'punya keputusan guru, urut `sortOrder`; `includeAll=true` menambahkan semua TP aktif mapel itu. TP yang sudah diganti ' +
          'versi baru (`active` false) tetap tampil selama masih dikaitkan. `locked` per murid = rapor semester itu sudah final ' +
          '(keputusan guru ditolak 409 `report_final`). Angka ini belum memengaruhi rapor. Semester/kelas/mapel harus milik ' +
          'sekolah ini (400 `invalid_reference`).',
        headers: schoolHeader,
        querystring: scopeQuery.extend({ includeAll: z.enum(['true', 'false']).optional() }),
        response: {
          200: z.object({
            aggregation: objectiveAggregationSchema,
            frozen: z
              .boolean()
              .describe('Semester memakai salinan beku konfigurasi (kriteria TP dan agregasi dari salinan)'),
            canInput: z.boolean().describe('Pengguna ini boleh mengisi keputusan guru untuk kelas+mapel ini'),
            objectives: z.array(
              z.object({
                id: z.uuid(),
                code: z.string().nullable(),
                description: z.string(),
                active: z.boolean(),
                sortOrder: z.number().int(),
                assessmentCount: z.number().int().describe('Jumlah penilaian sumatif terkait'),
                formativeCount: z.number().int().describe('Jumlah penilaian formatif terkait'),
                summary: z.object({
                  assessed: z.number().int().describe('Jumlah murid yang sudah berstatus'),
                  achieved: z.number().int().describe('Jumlah murid yang tercapai'),
                }),
              }),
            ),
            students: z.array(
              z.object({
                studentId: z.uuid(),
                name: z.string(),
                nis: z.string().nullable(),
                nisn: z
                  .string()
                  .nullable()
                  .describe('NISN, untuk dicocokkan dengan templat impor nilai e-Rapor'),
                locked: z.boolean(),
                cells: z
                  .array(objectiveCellSchema)
                  .describe('Satu sel per TP, urutan sama dengan `objectives`'),
              }),
            ),
          }),
          400: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { semesterId, classId, subjectId } = request.query;
      return tenant(request, async (tx) => {
        await requirePairRefs(tx, { semesterId, classId, subjectId });
        if (!(await canReadPair(tx, ctx, classId, subjectId))) throw notAllowed();
        const cfg = await loadGradingConfig(tx, semesterId);
        const { rows } = await subjectRosterOf(tx, classId, subjectId, semesterId, { historical: true });
        const studentIds = rows.map((s) => s.id);
        const result = await computeObjectiveAchievement(tx, {
          semesterId,
          classId,
          subjectId,
          studentIds,
          cfg,
          includeAll: request.query.includeAll === 'true',
        });
        const finals = studentIds.length
          ? await tx
              .select({ studentId: reportCard.studentId })
              .from(reportCard)
              .where(
                and(
                  eq(reportCard.semesterId, semesterId),
                  inArray(reportCard.studentId, studentIds),
                  eq(reportCard.status, 'final'),
                ),
              )
          : [];
        const locked = new Set(finals.map((f) => f.studentId));
        return {
          aggregation: result.aggregation,
          frozen: cfg.frozen !== null,
          canInput: await canInputPair(tx, ctx, classId, subjectId),
          objectives: result.objectives.map((o) => ({
            ...o,
            summary: summarizeObjective(studentIds.map((sid) => result.cells.get(sid)!.get(o.id)!)),
          })),
          students: rows.map((s) => ({
            studentId: s.id,
            name: s.name,
            nis: s.nis,
            nisn: s.nisn,
            locked: locked.has(s.id),
            cells: result.objectives.map((o) => ({
              objectiveId: o.id,
              ...result.cells.get(s.id)!.get(o.id)!,
            })),
          })),
        };
      });
    },
  );

  app.put(
    '/v1/grading/objective-achievement',
    {
      onRequest: inputGate,
      schema: {
        tags: tag,
        summary: 'Simpan keputusan guru atas ketercapaian TP',
        description:
          'Izin: `grade:input`, dan pemegang `grade:configure` atau guru pengampu kelas+mapel (selain itu 403); modul `grades`. ' +
          'Keputusan guru (override) per (murid, TP) pada semester itu, batch 1..500. Setiap record MENGGANTIKAN keputusan ' +
          'sebelumnya untuk (murid, TP) itu: `achieved` (true/false) menimpa status hitung, `levelLabel` (maks 60 karakter) dan ' +
          '`note` alasan (maks 500) opsional; yang dihilangkan atau null dikosongkan; ketiganya kosong menghapus keputusan. ' +
          'Hanya menyimpan keputusan, bukan hasil hitung. Murid harus anggota aktif kelas dan TP milik mapel itu (400 ' +
          '`invalid_reference`, `objective_subject_mismatch`); TP tidak harus aktif atau sudah dikaitkan ke penilaian. Ditolak ' +
          '409 `report_final` bila rapor salah satu murid itu pada semester tersebut sudah final (buka kembali rapornya lebih dulu). ' +
          'Murid dan TP yang sama dikirim dua kali: yang terakhir berlaku. Diaudit (`objective_achievement.save`).',
        headers: schoolHeader,
        body: z.object({
          semesterId: z.uuid(),
          classId: z.uuid(),
          subjectId: z.uuid(),
          records: z
            .array(
              z.object({
                studentId: z.uuid(),
                objectiveId: z.uuid(),
                achieved: z.boolean().nullable().optional(),
                levelLabel: z.string().trim().max(60).nullable().optional(),
                note: z.string().trim().max(500).nullable().optional(),
              }),
            )
            .min(1)
            .max(500),
        }),
        response: {
          200: z.object({ saved: z.number().int(), cleared: z.number().int() }),
          400: errorSchema,
          404: errorSchema,
          409: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { semesterId, classId, subjectId } = request.body;
      return tenant(request, async (tx) => {
        await requirePairRefs(tx, { semesterId, classId, subjectId });
        if (!(await canInputPair(tx, ctx, classId, subjectId))) throw notAllowed();
        const records = [
          ...new Map(request.body.records.map((r) => [`${r.studentId}:${r.objectiveId}`, r])).values(),
        ];
        const { rows } = await rosterOf(tx, classId);
        const allowed = new Set(rows.map((s) => s.id));
        if (records.some((r) => !allowed.has(r.studentId))) {
          throw invalidRef('Ada murid yang bukan anggota aktif kelas ini.');
        }
        await assertStudentsTakeSubject(tx, {
          classId,
          semesterId,
          subjectId,
          studentIds: [...new Set(records.map((r) => r.studentId))],
        });
        await assertObjectivesForSubject(tx, subjectId, [...new Set(records.map((r) => r.objectiveId))], {
          requireActive: false,
          maxCount: false,
        });
        await assertStudentsReportNotFinal(tx, semesterId, [...new Set(records.map((r) => r.studentId))]);
        let saved = 0;
        let cleared = 0;
        for (const r of records) {
          const values = {
            achieved: r.achieved ?? null,
            levelLabel: r.levelLabel || null,
            note: r.note || null,
          };
          if (values.achieved === null && values.levelLabel === null && values.note === null) {
            await tx
              .delete(studentObjectiveAchievement)
              .where(
                and(
                  eq(studentObjectiveAchievement.semesterId, semesterId),
                  eq(studentObjectiveAchievement.studentId, r.studentId),
                  eq(studentObjectiveAchievement.objectiveId, r.objectiveId),
                ),
              );
            cleared += 1;
            continue;
          }
          await tx
            .insert(studentObjectiveAchievement)
            .values({
              schoolId: ctx.schoolId,
              semesterId,
              classId,
              subjectId,
              studentId: r.studentId,
              objectiveId: r.objectiveId,
              ...values,
              updatedBy: ctx.userId,
            })
            .onConflictDoUpdate({
              target: [
                studentObjectiveAchievement.semesterId,
                studentObjectiveAchievement.studentId,
                studentObjectiveAchievement.objectiveId,
              ],
              set: { classId, subjectId, ...values, updatedBy: ctx.userId, updatedAt: new Date() },
            });
          saved += 1;
        }
        await audit(tx, ctx, 'objective_achievement.save', 'semester', semesterId, {
          classId,
          subjectId,
          saved,
          cleared,
        });
        return { saved, cleared };
      });
    },
  );
}
