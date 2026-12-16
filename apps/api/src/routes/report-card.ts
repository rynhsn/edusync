import {
  DEFAULT_NARRATIVE_HIGH_TEMPLATE,
  DEFAULT_NARRATIVE_LOW_TEMPLATE,
  interimLayoutSchema,
  isValidNarrativeTemplate,
  NARRATIVE_MAX_ITEMS_LIMIT,
  NARRATIVE_TEMPLATE_MAX_LENGTH,
  type ReportDocumentV2,
  reportDocumentResponseSchema,
  reportDocumentSchemaVersion,
  reportLayoutSchema,
} from '@edusync/contracts';
import {
  and,
  eq,
  inArray,
  max,
  reportCard,
  reportCardSection,
  reportCardSnapshot,
  reportSetting,
  semester,
  student,
  subject,
  type Tx,
  withTenant,
} from '@edusync/db';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ensureSemesterFrozen } from '../grading-config-lib';
import { errorSchema, HttpError } from '../http-error';
import { requireModule, requirePermission, type TenantContext } from '../identity/guards';
import { buildLedger } from '../ledger-lib';
import { notifyReportCards } from '../messaging-lib';
import { resolvePrincipal } from '../principal-lib';
import {
  canViewClass,
  canWriteClass,
  reportNotAllowed as notAllowed,
  resolveReportStudent as resolveStudent,
} from '../report-card-access-lib';
import {
  buildDocument,
  cocurricularMissing,
  completenessOf,
  countStaleNarratives,
  documentSummary,
  liveSummary,
  loadClassContext,
  loadReportExtras,
  loadReportSettings,
  loadSectionNotes,
  requireSemesterClass,
} from '../report-card-lib';
import { buildInterim, requireComponents } from '../report-interim-lib';
import { interimTemplateSchema } from '../report-interim-template';
import { assertStudentsReportNotFinal } from '../report-lock-lib';
import { reportReadiness } from '../report-readiness-lib';
import { withResponses } from '../report-response-lib';
import { buildSupplement } from '../report-supplement-lib';
import { audit, guarded, schoolHeader } from './helpers';

const tag = ['Report cards'];
const MODULE = 'grades';

/** Pengaturan mentah + kepala sekolah dari Penandatangan (hanya bila ditandai; cadangan tidak diulang di sini). */
async function settingsView(tx: Tx, schoolId: string) {
  const p = await resolvePrincipal(tx, schoolId);
  return {
    ...(await loadReportSettings(tx)),
    ...(p?.source === 'signer' ? { signerPrincipal: { name: p.name, nip: p.nip } } : {}),
  };
}

const readGate = [requirePermission('report_card:read'), requireModule(MODULE)];

const settingsSchema = z.object({
  principalName: z.string().nullable().describe('Nama kepala sekolah untuk tanda tangan'),
  principalNip: z.string().nullable(),
  signerPrincipal: z
    .object({ name: z.string(), nip: z.string().nullable() })
    .optional()
    .describe(
      'Dihilangkan bila belum ada kepala sekolah ditandai di menu Surat > Penandatangan. Bila ada, dokumen memakainya dan ' +
        '`principalName`/`principalNip` hanya cadangan. Hanya baca.',
    ),
  city: z.string().nullable().describe('Kota tempat rapor diterbitkan'),
  address: z.string().nullable().describe('Alamat sekolah pada kop rapor'),
  descA: z.string().describe('Deskripsi capaian untuk predikat A'),
  descB: z.string(),
  descC: z.string(),
  descD: z.string(),
  showRank: z.boolean().describe('Tampilkan peringkat kelas pada rapor'),
  showCocurricular: z
    .boolean()
    .describe('Tampilkan bagian deskripsi kokurikuler pada PDF rapor (bawaan mati)'),
  showGuardianResponse: z
    .boolean()
    .describe('Tampilkan bagian tanggapan orang tua/wali pada PDF rapor (bawaan mati)'),
  responseWindowDays: z
    .number()
    .int()
    .nullable()
    .describe('Jendela tanggapan wali sejak finalisasi, dalam hari (1-365); null = tanpa batas. Bawaan 30'),
  narrativeMaxItems: z
    .number()
    .int()
    .describe('Narasi dari TP: jumlah TP paling banyak per sisi (tinggi dan rendah), 1-5. Bawaan 2'),
  narrativeHighTemplate: z
    .string()
    .nullable()
    .describe(
      `Templat kalimat sisi tinggi memuat {tp}; null = templat bawaan ("${DEFAULT_NARRATIVE_HIGH_TEMPLATE}")`,
    ),
  interimTemplate: interimTemplateSchema
    .nullable()
    .describe('Templat rapor sementara; null = belum diatur, tombol cetak meminta templat diatur dulu'),
  reportLayout: reportLayoutSchema.describe(
    'Tata letak PDF rapor hasil belajar dari designer; bawaan bila belum diatur',
  ),
  narrativeLowTemplate: z
    .string()
    .nullable()
    .describe(
      `Templat kalimat sisi rendah memuat {tp}; null = templat bawaan ("${DEFAULT_NARRATIVE_LOW_TEMPLATE}")`,
    ),
});

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .default(null)
    .transform((v) => (v === '' ? null : v));
const descText = z.string().trim().min(1).max(500);

const narrativeTemplate = z
  .string()
  .trim()
  .max(NARRATIVE_TEMPLATE_MAX_LENGTH)
  .nullable()
  .optional()
  .transform((v) => (v === '' ? null : v))
  .refine((v) => v === undefined || v === null || isValidNarrativeTemplate(v), {
    message: 'Templat harus memuat {tp}.',
  })
  .describe(
    'Memuat {tp}, maksimal 300 karakter; null atau kosong = templat bawaan; dihilangkan = tidak berubah',
  );

const settingsBody = z.object({
  principalName: optionalText(120),
  principalNip: optionalText(40),
  city: optionalText(80),
  address: optionalText(300),
  descA: descText,
  descB: descText,
  descC: descText,
  descD: descText,
  showRank: z.boolean().default(false),
  showCocurricular: z.boolean().optional().describe('Dihilangkan = tidak berubah'),
  showGuardianResponse: z.boolean().optional().describe('Dihilangkan = tidak berubah'),
  responseWindowDays: z
    .number()
    .int()
    .min(1)
    .max(365)
    .nullable()
    .optional()
    .describe('Dihilangkan = tidak berubah; null = tanpa batas'),
  narrativeMaxItems: z
    .number()
    .int()
    .min(1)
    .max(NARRATIVE_MAX_ITEMS_LIMIT)
    .optional()
    .describe('Dihilangkan = tidak berubah'),
  narrativeHighTemplate: narrativeTemplate,
  narrativeLowTemplate: narrativeTemplate,
  interimTemplate: interimTemplateSchema
    .nullable()
    .optional()
    .describe(
      'Dihilangkan = tidak berubah; null = hapus templat; komponen kolom harus milik sekolah (400 `invalid_reference`)',
    ),
  reportLayout: reportLayoutSchema
    .nullable()
    .optional()
    .describe('Tata letak PDF rapor hasil belajar; dihilangkan = tidak berubah; null = kembali ke bawaan'),
});

const sectionText = z
  .string()
  .trim()
  .max(1000)
  .nullable()
  .optional()
  .transform((v) => (v === '' ? null : v));

const semesterQuery = z.object({ semesterId: z.uuid() });
const listQuery = z.object({ semesterId: z.uuid(), classId: z.uuid() });
const studentParams = z.object({ studentId: z.uuid() });

/** Versi riwayat terakhir per siswa pada semester itu, untuk menomori peristiwa berikutnya. */
async function latestSnapshotVersions(tx: Tx, semesterId: string) {
  const rows = await tx
    .select({ studentId: reportCardSnapshot.studentId, v: max(reportCardSnapshot.version) })
    .from(reportCardSnapshot)
    .where(eq(reportCardSnapshot.semesterId, semesterId))
    .groupBy(reportCardSnapshot.studentId);
  return new Map(rows.map((r) => [r.studentId, r.v ?? 0]));
}

/** Rapor: pengaturan, daftar kelas, dokumen per siswa, catatan wali kelas, finalisasi. Modul `grades`. */
export async function reportCardRoutes(instance: FastifyInstance) {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const tenant = <T>(request: { ctx?: TenantContext; server: FastifyInstance }, fn: (tx: Tx) => Promise<T>) =>
    withTenant(request.server.tenantDb, [(request.ctx as TenantContext).schoolId], fn);

  async function requireSemester(tx: Tx, semesterId: string) {
    const [sem] = await tx.select().from(semester).where(eq(semester.id, semesterId));
    if (!sem) throw new HttpError(400, 'invalid_reference', 'Semester tidak ditemukan.');
    return sem;
  }

  /* ---------- Pengaturan ---------- */

  app.get(
    '/v1/report-cards/settings',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Pengaturan rapor',
        description:
          'Izin: `report_card:read`; modul `grades`. Penanda tangan, kota, alamat, deskripsi capaian per predikat ' +
          '(A-D), dan tampilan peringkat. Sekolah yang belum mengaturnya mendapat nilai bawaan (deskripsi bawaan ' +
          'bahasa Indonesia, tanpa peringkat).',
        headers: schoolHeader,
        response: { 200: settingsSchema, ...guarded },
      },
    },
    async (request) => tenant(request, (tx) => settingsView(tx, (request.ctx as TenantContext).schoolId)),
  );

  app.put(
    '/v1/report-cards/settings',
    {
      onRequest: [requirePermission('report_card:manage'), requireModule(MODULE)],
      // Tata letak boleh memuat logo kedua (data URL sampai 400 KB) di kedua dokumen.
      bodyLimit: 2 * 1024 * 1024,
      schema: {
        tags: tag,
        summary: 'Ubah pengaturan rapor',
        description:
          'Izin: `report_card:manage`; modul `grades`. Mengganti seluruh pengaturan. Teks kosong pada nama, NIP, ' +
          'kota, dan alamat disimpan sebagai kosong (null); deskripsi capaian wajib terisi (400 galat validasi). ' +
          '`showCocurricular`, `showGuardianResponse` (bendera bagian PDF, bawaan mati) dan `responseWindowDays` (1-365 hari ' +
          'atau null = tanpa batas, bawaan 30) bersifat opsional: dihilangkan = tidak berubah. Narasi dari TP (opsional, ' +
          'dihilangkan = tidak berubah): `narrativeMaxItems` (1-5 TP per sisi, bawaan 2), `narrativeHighTemplate` dan ' +
          '`narrativeLowTemplate` (kalimat memuat `{tp}`, maksimal 300 karakter; null atau kosong = templat bawaan; templat tanpa ' +
          '`{tp}` ditolak 400 galat validasi). Tidak dijaga `report_final` (tidak mengubah angka; rapor final dibaca dari ' +
          'snapshot; draf memakai pengaturan terbaru). `interimTemplate` (opsional, dihilangkan = tidak berubah, null = hapus): templat rapor ' +
          'sementara, 1-6 kolom komponen; komponen yang bukan milik sekolah ditolak 400 `invalid_reference`. `reportLayout` (opsional, ' +
          'dihilangkan = tidak berubah, null = bawaan): tata letak PDF rapor dari designer (kertas, kop, urutan/judul blok, kolom ' +
          'tabel nilai, penanda tangan, huruf, warna judul tabel, baris identitas, logo kedua sebagai data URL PNG/JPEG sampai 400 KB, ' +
          'dan tabel isian buatan sekolah `customTables` yang dirujuk blok `custom:<id>`). Body sampai 2 MB.',
        headers: schoolHeader,
        body: settingsBody,
        response: { 200: settingsSchema, 400: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        if (request.body.interimTemplate) {
          await requireComponents(
            tx,
            request.body.interimTemplate.columns.map((x) => x.componentId),
          );
        }
        // Bagian opsional yang dihilangkan tidak ikut ditulis: sisipan pertama memakai bawaan kolom, pembaruan membiarkannya.
        const {
          showCocurricular,
          showGuardianResponse,
          responseWindowDays,
          narrativeMaxItems,
          narrativeHighTemplate,
          narrativeLowTemplate,
          interimTemplate,
          reportLayout,
          ...core
        } = request.body;
        const optional = {
          ...(showCocurricular !== undefined ? { showCocurricular } : {}),
          ...(showGuardianResponse !== undefined ? { showGuardianResponse } : {}),
          ...(responseWindowDays !== undefined ? { responseWindowDays } : {}),
          ...(narrativeMaxItems !== undefined ? { narrativeMaxItems } : {}),
          ...(narrativeHighTemplate !== undefined ? { narrativeHighTemplate } : {}),
          ...(narrativeLowTemplate !== undefined ? { narrativeLowTemplate } : {}),
          ...(interimTemplate !== undefined ? { interimTemplate } : {}),
          ...(reportLayout !== undefined ? { reportLayout } : {}),
        };
        await tx
          .insert(reportSetting)
          .values({ schoolId: ctx.schoolId, ...core, ...optional })
          .onConflictDoUpdate({
            target: reportSetting.schoolId,
            set: { ...core, ...optional, updatedAt: new Date() },
          });
        await audit(tx, ctx, 'report_card.settings_update', 'report_setting', ctx.schoolId, {
          showRank: request.body.showRank,
          ...optional,
        });
        return settingsView(tx, ctx.schoolId);
      });
    },
  );

  const schoolReportSchema = z.object({
    subjectIds: z
      .array(z.uuid())
      .nullable()
      .describe('Mapel rapor sekolah; null = belum diatur (unduhan memakai semua mapel kelas)'),
  });

  app.get(
    '/v1/report-cards/settings/school-report',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Mapel rapor sekolah',
        description:
          'Izin: `report_card:read`; modul `grades`. Daftar mapel bawaan untuk unduhan rapor sekolah "pilih mapel" ' +
          '(mis. mapel yang tidak dicetak di e-Rapor), sama untuk semua pengguna sekolah. null = belum diatur.',
        headers: schoolHeader,
        response: { 200: schoolReportSchema, ...guarded },
      },
    },
    async (request) =>
      tenant(request, async (tx) => {
        const [s] = await tx.select({ ids: reportSetting.schoolReportSubjects }).from(reportSetting);
        return { subjectIds: s?.ids ?? null };
      }),
  );

  app.put(
    '/v1/report-cards/settings/school-report',
    {
      onRequest: [requirePermission('report_card:manage'), requireModule(MODULE)],
      schema: {
        tags: tag,
        summary: 'Ubah mapel rapor sekolah',
        description:
          'Izin: `report_card:manage`; modul `grades`. Mengganti daftar mapel rapor sekolah; null = hapus pengaturan ' +
          '(semua mapel). Daftar kosong ditolak 400 galat validasi; mapel yang bukan milik sekolah ditolak 400 ' +
          '`invalid_reference`. Pengaturan rapor lain tidak berubah.',
        headers: schoolHeader,
        body: z.object({
          subjectIds: z.array(z.uuid()).min(1).max(200).nullable().describe('null = semua mapel'),
        }),
        response: { 200: schoolReportSchema, 400: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const ids = request.body.subjectIds && [...new Set(request.body.subjectIds)];
        if (ids) {
          const found = await tx.select({ id: subject.id }).from(subject).where(inArray(subject.id, ids));
          if (found.length !== ids.length) {
            throw new HttpError(400, 'invalid_reference', 'Mapel tidak ditemukan.');
          }
        }
        await tx
          .insert(reportSetting)
          .values({ schoolId: ctx.schoolId, schoolReportSubjects: ids })
          .onConflictDoUpdate({
            target: reportSetting.schoolId,
            set: { schoolReportSubjects: ids, updatedAt: new Date() },
          });
        await audit(tx, ctx, 'report_card.school_report_update', 'report_setting', ctx.schoolId, {
          subjectIds: ids,
        });
        return { subjectIds: ids };
      });
    },
  );

  /* ---------- Daftar kelas ---------- */

  app.get(
    '/v1/report-cards',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Daftar rapor satu kelas',
        description:
          'Izin: `report_card:read`; modul `grades`. Murid aktif dan lulusan kelas pada tahun ajaran kelas itu (urut nama) dengan status rapor, ada tidaknya ' +
          'catatan wali kelas, rata-rata nilai akhir mapel, dan kelengkapan nilai (`subjectsGraded` dari ' +
          '`subjectsTotal`; mapel = yang punya penilaian di kelas itu pada semester itu). `cocurricularMissing: true` (sparse, ' +
          'lencana info; tidak memengaruhi finalisasi) bila rapor masih draf, rombel ikut program kokurikuler aktif yang tampil ' +
          'di rapor, dan murid belum punya penilaiannya. Rapor final memakai snapshot. Hanya pemegang `report_card:manage`, kepala sekolah, kurikulum, atau wali kelas itu (selain itu ' +
          '403). Semester/kelas harus milik sekolah ini dan satu tahun ajaran (400 `invalid_reference`).',
        headers: schoolHeader,
        querystring: listQuery,
        response: {
          200: z.array(
            z.object({
              studentId: z.uuid(),
              name: z.string(),
              nis: z.string().nullable(),
              status: z.enum(['draft', 'final']),
              hasNote: z.boolean(),
              average: z.number().nullable(),
              subjectsGraded: z.number().int(),
              subjectsTotal: z.number().int(),
              cocurricularMissing: z
                .literal(true)
                .optional()
                .describe(
                  'Lencana info, hanya bila true: rombel ikut program kokurikuler aktif yang tampil di rapor tetapi murid ini belum punya penilaian pada semester itu. Tidak memengaruhi finalisasi',
                ),
            }),
          ),
          400: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { semesterId, classId } = request.query;
      return tenant(request, async (tx) => {
        const { sem, cls } = await requireSemesterClass(tx, semesterId, classId);
        if (!(await canViewClass(tx, ctx, cls.homeroomTeacherId))) throw notAllowed();
        const c = await loadClassContext(tx, sem, cls);
        const rows = c.roster.length
          ? await tx
              .select()
              .from(reportCard)
              .where(
                and(
                  eq(reportCard.semesterId, semesterId),
                  inArray(
                    reportCard.studentId,
                    c.roster.map((s) => s.id),
                  ),
                ),
              )
          : [];
        const extras = await loadReportExtras(tx, c);
        const noCocurricular = await cocurricularMissing(
          tx,
          sem,
          cls.id,
          c.roster.map((s) => s.id),
        );
        return c.roster.map((s) => {
          const row = rows.find((r) => r.studentId === s.id);
          const frozen = row?.status === 'final' && row.snapshot ? (row.snapshot as ReportDocumentV2) : null;
          const base = frozen ? documentSummary(frozen) : liveSummary(c, s.id);
          // Mode deskriptif (K10): kelengkapan = deskripsi per mapel (sama dengan finalisasi), bukan nilai akhir; rata-rata tetap
          // angka (staf). Dokumen beku memakai mode saat dibekukan; draf memakai mode tingkat kelas sekarang.
          const descriptive = frozen
            ? frozen.reportMode === 'descriptive'
            : extras.reportMode === 'descriptive';
          const completeness = !descriptive
            ? {}
            : frozen
              ? {
                  // Deskripsi manual atau otomatis dari TP (3.4) sama-sama memenuhi kelengkapan; teks v1 per predikat tidak ada di mode ini.
                  subjectsGraded: frozen.subjects.filter((sub) => sub.descriptionSource !== undefined).length,
                  subjectsTotal: frozen.subjects.length,
                }
              : completenessOf(c, extras, s.id);
          return {
            studentId: s.id,
            name: s.name,
            nis: s.nis,
            status: row?.status ?? ('draft' as const),
            hasNote: Boolean(row?.homeroomNote),
            ...base,
            ...completeness,
            ...(row?.status !== 'final' && noCocurricular.has(s.id)
              ? { cocurricularMissing: true as const }
              : {}),
          };
        });
      });
    },
  );

  app.get(
    '/v1/report-cards/readiness',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Daftar cek kesiapan rapor satu kelas',
        description:
          'Izin: `report_card:read` + hak lihat kelas; modul `grades`. Mapel yang diharapkan = alokasi kurikulum tingkat/program kelas, pengampu ' +
          'kelas, dan mapel yang sudah dinilai. Tiap mapel: pengampu (null = belum ada), `teacherLinked` (pengampu punya akun; ' +
          'tanpa akun guru tidak bisa mengisi nilai), dan `assessed` (punya penilaian yang dihitung ke nilai akhir; tanpa itu ' +
          'mapel tidak muncul di rapor dan finalisasi tidak memperingatkan). `exams`: ujian semester itu untuk kelas ini yang ' +
          'sudah dikerjakan tetapi hasilnya belum dikirim ke nilai kelas ini. Hanya baca; tidak memblokir finalisasi.',
        headers: schoolHeader,
        querystring: listQuery,
        response: {
          200: z.object({
            subjects: z.array(
              z.object({
                subjectId: z.uuid(),
                name: z.string(),
                teacherName: z.string().nullable(),
                teacherLinked: z.boolean(),
                assessed: z.boolean(),
              }),
            ),
            exams: z.array(
              z.object({
                examId: z.uuid(),
                title: z.string(),
                subjectName: z.string(),
                submitted: z
                  .number()
                  .int()
                  .describe('Jumlah pengerjaan yang sudah dikumpulkan (semua kelas peserta)'),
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
        const { cls } = await requireSemesterClass(tx, semesterId, classId);
        if (!(await canViewClass(tx, ctx, cls.homeroomTeacherId))) throw notAllowed();
        return reportReadiness(tx, semesterId, cls);
      });
    },
  );

  /* ---------- Rapor sementara ---------- */

  app.get(
    '/v1/report-cards/interim',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Rapor sementara satu kelas',
        description:
          'Izin: `report_card:read` + hak lihat kelas (pemegang `report_card:manage`, kepala sekolah, kurikulum, atau wali kelas itu; ' +
          'selain itu 403); modul `grades`. Bahan cetak rapor sementara tengah semester menurut templat sekolah ' +
          '(`interimTemplate` di pengaturan rapor); templat belum diatur: 400 `interim_template_missing`. Murid dan mapel sama dengan ' +
          'daftar rapor (termasuk saringan mapel pilihan per murid). `columns` = kolom nilai menurut templat (judul = judul templat ' +
          'atau nama komponen); tiap `cells` sejajar dengan `columns` = rata-rata persentase skor (nilai / skor maksimum x 100) ' +
          'pada penilaian komponen itu, dibulatkan ke bilangan bulat; `null` bila belum ada skor. Penilaian asesmen awal ' +
          '(`purpose = initial`) dan skor kosong diabaikan. `titles` sudah terisi `{tahun}` dan `{semester}`. `groups` berurutan menurut ' +
          '`ref_subject_group.sort` (`label: null` = mapel tanpa kelompok, paling akhir); mapel dalam kelompok berurutan seperti rapor. ' +
          '`place` = tempat templat, cadangan kota pengaturan rapor. Dihitung dari nilai terkini (bukan snapshot). Semester/kelas ' +
          'tidak sah atau beda tahun ajaran: 400 `invalid_reference`.',
        headers: schoolHeader,
        querystring: listQuery,
        response: {
          200: z.object({
            school: z.object({
              name: z.string(),
              address: z.string().nullable(),
              city: z.string().nullable(),
            }),
            className: z.string(),
            semesterName: z.string(),
            academicYear: z.string(),
            homeroomTeacher: z.object({ name: z.string(), nip: z.string().nullable() }).nullable(),
            principal: z.object({ name: z.string(), nip: z.string().nullable() }).nullable(),
            titles: z.array(z.string()),
            showGroupHeadings: z.boolean(),
            layout: interimLayoutSchema.describe(
              'Tata letak dari designer (kertas, kop, blok, penanda tangan)',
            ),
            place: z.string().nullable(),
            columns: z.array(z.object({ componentId: z.uuid(), heading: z.string() })),
            groups: z.array(
              z.object({
                label: z.string().nullable(),
                section: z.string().nullable(),
                subjects: z.array(z.object({ id: z.uuid(), name: z.string() })),
              }),
            ),
            students: z.array(
              z.object({
                id: z.uuid(),
                name: z.string(),
                nis: z.string().nullable(),
                nisn: z.string().nullable(),
                rows: z.array(
                  z.object({
                    subjectId: z.uuid(),
                    cells: z.array(z.number().int().nullable()),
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
        const { sem, cls } = await requireSemesterClass(tx, semesterId, classId);
        if (!(await canViewClass(tx, ctx, cls.homeroomTeacherId))) throw notAllowed();
        const c = await loadClassContext(tx, sem, cls);
        const tpl = c.reportSettings.interimTemplate;
        if (!tpl) {
          throw new HttpError(400, 'interim_template_missing', 'Templat rapor sementara belum diatur.');
        }
        return {
          school: { name: c.schoolName, address: c.reportSettings.address, city: c.reportSettings.city },
          className: cls.name,
          semesterName: sem.name,
          academicYear: c.yearName,
          homeroomTeacher: c.homeroomTeacher,
          ...(await buildInterim(tx, c, tpl)),
        };
      });
    },
  );

  app.get(
    '/v1/report-cards/supplement',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Pelengkap rapor satu kelas',
        description:
          'Izin: `report_card:read` + hak lihat kelas (sama dengan rapor sementara); modul `grades`. Bahan cetak Pelengkap Rapor: ' +
          'identitas sekolah (nama resmi, NPSN, jenjang, alamat, kontak), identitas tiap murid daftar rapor semester itu (data diri, ' +
          'data penerimaan, ayah/ibu/wali dari wali murid tertaut; wali utama didahulukan bila satu relasi tercatat dua kali), dan ' +
          'mutasi masuk/keluar murid (urut tanggal). `authority` = kementerian pembina jenjang (`kemendikdasmen`/`kemenag`), null ' +
          'bila jenjang sekolah belum dipetakan. `place` = kota pengaturan rapor. `principal` = kepala sekolah dokumen. ' +
          'Semester/kelas tidak sah atau beda tahun ajaran: 400 `invalid_reference`.',
        headers: schoolHeader,
        querystring: listQuery,
        response: {
          200: z.object({
            school: z.object({
              name: z.string(),
              npsn: z.string().nullable(),
              levelName: z.string().nullable(),
              levelKey: z
                .string()
                .nullable()
                .describe('Kunci jenjang (`ref_education_profile.key`, mis. `smp`)'),
              authority: z.enum(['kemendikdasmen', 'kemenag']).nullable(),
              street: z.string().nullable(),
              village: z.string().nullable(),
              district: z.string().nullable(),
              city: z.string().nullable(),
              province: z.string().nullable(),
              postalCode: z.string().nullable(),
              phone: z.string().nullable(),
              email: z.string().nullable(),
              website: z.string().nullable(),
            }),
            place: z.string().nullable(),
            principal: z.object({ name: z.string(), nip: z.string().nullable() }).nullable(),
            students: z.array(
              z.object({
                id: z.uuid(),
                name: z.string(),
                nis: z.string().nullable(),
                nisn: z.string().nullable(),
                birthPlace: z.string().nullable(),
                birthDate: z.string().nullable(),
                gender: z.enum(['L', 'P']),
                religion: z.string().nullable(),
                familyStatus: z.string().nullable(),
                childOrder: z.number().int().nullable(),
                address: z.string().nullable(),
                phone: z.string().nullable(),
                previousSchool: z.string().nullable(),
                admittedClass: z.string().nullable(),
                admittedOn: z.string().nullable(),
                father: z
                  .object({
                    name: z.string(),
                    address: z.string().nullable(),
                    phone: z.string().nullable(),
                    occupation: z.string().nullable(),
                  })
                  .nullable(),
                mother: z
                  .object({
                    name: z.string(),
                    address: z.string().nullable(),
                    phone: z.string().nullable(),
                    occupation: z.string().nullable(),
                  })
                  .nullable(),
                guardian: z
                  .object({
                    name: z.string(),
                    address: z.string().nullable(),
                    phone: z.string().nullable(),
                    occupation: z.string().nullable(),
                  })
                  .nullable(),
                transfers: z.array(
                  z.object({
                    direction: z.enum(['in', 'out']),
                    effectiveOn: z.string(),
                    className: z.string().nullable(),
                    reason: z.string(),
                    reasonNote: z.string().nullable(),
                    counterpartSchoolName: z.string().nullable(),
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
        const { sem, cls } = await requireSemesterClass(tx, semesterId, classId);
        if (!(await canViewClass(tx, ctx, cls.homeroomTeacherId))) throw notAllowed();
        return buildSupplement(tx, ctx.schoolId, cls, sem);
      });
    },
  );

  /* ---------- Legger ---------- */

  const predicateCell = z.enum(['A', 'B', 'C', 'D']).nullable();
  app.get(
    '/v1/report-cards/ledger',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Legger satu kelas',
        description:
          'Izin: `report_card:read`; modul `grades`. Matriks murid x mapel untuk satu kelas pada satu semester: nilai akhir, ' +
          'predikat, rata-rata, peringkat (hanya bila ada: pengaturan rapor menampilkan peringkat atau tertera di snapshot), ' +
          'ketidakhadiran (sakit, izin, alpa, terlambat), status rapor, dan sumber angka. Daftar murid sama dengan daftar rapor ' +
          '(aktif, lulusan, dan murid yang keluar sesudah semester berakhir). Rapor final dibaca dari snapshot (`source: snapshot`); ' +
          'draf dihitung dari nilai terkini dengan rumus yang sama dengan rapor dan rekap (`source: live`). Kolom mapel = mapel ' +
          'yang dinilai di kelas itu pada semester itu, ditambah mapel yang hanya ada di snapshot. Sel mapel yang tidak diambil ' +
          'murid itu (mapel pilihan) membawa `notTaken: true`; kunci itu absen bila tidak berlaku. `belowKkm: true` hanya bila ' +
          'nilai di bawah KKM. `reportMode: descriptive` (hanya bila tingkat kelas bermode rapor deskriptif) menandai bahwa angka ' +
          'ini khusus staf dan tidak untuk dibagikan ke wali. Hanya pemegang `report_card:manage`, kepala sekolah, kurikulum, ' +
          'atau wali kelas itu (selain itu 403). Semester/kelas harus milik sekolah ini dan satu tahun ajaran (400 ' +
          '`invalid_reference`). Unduhan Excel dan cetak dibuat di klien dari respons ini.',
        headers: schoolHeader,
        querystring: listQuery,
        response: {
          200: z.object({
            semester: z.object({ id: z.uuid(), name: z.string(), academicYear: z.string() }),
            class: z.object({ id: z.uuid(), name: z.string(), level: z.string() }),
            reportMode: z.literal('descriptive').optional(),
            showRank: z.boolean(),
            subjects: z.array(z.object({ id: z.uuid(), name: z.string(), kkm: z.number() })),
            students: z.array(
              z.object({
                studentId: z.uuid(),
                name: z.string(),
                nis: z.string().nullable(),
                status: z.enum(['draft', 'final']),
                source: z.enum(['snapshot', 'live']),
                cells: z.array(
                  z.object({
                    subjectId: z.uuid(),
                    final: z.number().nullable(),
                    predicate: predicateCell,
                    belowKkm: z.literal(true).optional(),
                    notTaken: z.literal(true).optional(),
                  }),
                ),
                average: z.number().nullable(),
                subjectsGraded: z.number().int(),
                subjectsTotal: z.number().int(),
                rank: z.object({ position: z.number().int(), of: z.number().int() }).nullable(),
                attendance: z.object({
                  sick: z.number().int(),
                  excused: z.number().int(),
                  absent: z.number().int(),
                  late: z.number().int(),
                }),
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
        const { sem, cls } = await requireSemesterClass(tx, semesterId, classId);
        if (!(await canViewClass(tx, ctx, cls.homeroomTeacherId))) throw notAllowed();
        return buildLedger(tx, await loadClassContext(tx, sem, cls));
      });
    },
  );

  /* ---------- Dokumen ---------- */

  app.get(
    '/v1/report-cards/:studentId',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Dokumen rapor satu murid',
        description:
          'Izin: `report_card:read`; modul `grades`. Rapor final dikembalikan dari snapshot saat finalisasi; rapor ' +
          'draft dihitung langsung dari nilai terkini memakai rumus yang sama dengan rekap penilaian. Mapel = yang ' +
          'punya penilaian di kelas murid pada semester itu ditambah mapel yang diampu di kelas itu (belum dinilai: ' +
          '`final` null); deskripsi capaian diisi otomatis dari pengaturan rapor menurut predikat. `attendance` ' +
          'menghitung hari yang tercatat pada rentang semester, kecuali sakit/izin/alpa diisi tangan lewat ' +
          '`PUT /v1/report-cards/attendance` (`attendance.manual` true). `rank` hanya ada bila ' +
          'pengaturan menampilkan peringkat (rata-rata sama berbagi peringkat). Hanya pemegang `report_card:manage`, ' +
          'kepala sekolah, kurikulum, atau wali kelas murid itu (selain itu 403). 404 `not_found` bila murid tidak ' +
          'ada atau tidak terdaftar di kelas pada tahun ajaran semester itu. Bagian v2 hanya ada bila dipakai (sparse): ' +
          '`schemaVersion` (hanya bila 2; draf membawa versi yang akan ditulis bila difinalkan), `reportMode` ' +
          '(`descriptive` bila tingkat kelas bermode deskriptif Fase A; angka tetap ada untuk staf), `cocurricularNote`, ' +
          '`cocurricular` (penilaian kokurikuler terstruktur per program: butir, tingkat rubrik, catatan; hanya bila murid punya ' +
          'penilaian pada program yang tampil di rapor; label dibekukan di snapshot; server tidak pernah mengisi `cocurricularNote` otomatis), ' +
          '`schoolNsm` (NSM madrasah untuk kop, hanya bila terisi; dibekukan di snapshot), `expertise` (bidang/program/konsentrasi keahlian untuk kop SMK, hanya bila sakelar `reportGrouped` menyala dan jurusan rombel ditautkan ke konsentrasi), `subjects[].group` (kelompok mapel beku {key,label,section}, hanya bila sakelar `reportGrouped` menyala dan mapel punya kelompok; mapel diurut per kelompok), `developmentNote` (hanya mode deskriptif), `subjects[].descriptionSource` (`manual` bila ada deskripsi manual, `objectives` bila ' +
          'dari TP berstatus murid itu; absen = dari predikat), `subjects[].objectives` (ringkasan TP, hanya bila ada TP berstatus) dan ' +
          '`guardianResponses` (tanggapan wali, bukan isi snapshot; terlihat staf yang berhak). Rapor final v1 dikembalikan ' +
          'persis seperti dulu.',
        headers: schoolHeader,
        params: studentParams,
        querystring: semesterQuery,
        response: { 200: reportDocumentResponseSchema, 400: errorSchema, 404: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const sem = await requireSemester(tx, request.query.semesterId);
        const { stu, row, classId } = await resolveStudent(tx, sem, request.params.studentId);
        const { cls } = await requireSemesterClass(tx, sem.id, classId);
        if (!(await canViewClass(tx, ctx, cls.homeroomTeacherId))) throw notAllowed();
        if (row?.status === 'final' && row.snapshot) {
          const frozen = {
            ...(row.snapshot as ReportDocumentV2),
            status: 'final' as const,
            ...(row.schemaVersion === 2 ? { schemaVersion: 2 as const } : {}),
          };
          return withResponses(tx, frozen, sem.id, stu.id);
        }
        const c = await loadClassContext(tx, sem, cls, [stu.id]);
        const extras = await loadReportExtras(tx, c, [stu.id]);
        const notes = await loadSectionNotes(tx, sem.id);
        const doc = await buildDocument(tx, c, stu, row?.homeroomNote ?? null, {
          reportMode: extras.reportMode,
          narratives: extras.narratives.get(stu.id),
          objectives: extras.objectives.get(stu.id),
          ...notes.get(stu.id),
        });
        const live = reportDocumentSchemaVersion(doc) === 2 ? { ...doc, schemaVersion: 2 as const } : doc;
        return withResponses(tx, live, sem.id, stu.id);
      });
    },
  );

  /* ---------- Catatan wali kelas ---------- */

  app.put(
    '/v1/report-cards/note',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Simpan catatan wali kelas',
        description:
          'Izin: `report_card:read`, dan pemegang `report_card:manage` atau wali kelas murid itu (selain itu 403). ' +
          '`note` maksimal 500 karakter; null atau teks kosong menghapus catatan. Ditolak 409 `report_final` bila ' +
          'rapor sudah final (buka kembali dulu). 404 `not_found` bila murid tidak terdaftar di kelas pada tahun ' +
          'ajaran semester itu.',
        headers: schoolHeader,
        body: z.object({
          semesterId: z.uuid(),
          studentId: z.uuid(),
          note: z
            .string()
            .trim()
            .max(500)
            .nullable()
            .transform((v) => (v === '' ? null : v)),
        }),
        response: {
          200: z.object({ ok: z.literal(true), note: z.string().nullable() }),
          400: errorSchema,
          404: errorSchema,
          409: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { semesterId, studentId, note } = request.body;
      return tenant(request, async (tx) => {
        const sem = await requireSemester(tx, semesterId);
        const { row, classId } = await resolveStudent(tx, sem, studentId);
        const { cls } = await requireSemesterClass(tx, sem.id, classId);
        if (!(await canWriteClass(tx, ctx, cls.homeroomTeacherId))) throw notAllowed();
        if (row?.status === 'final') {
          throw new HttpError(
            409,
            'report_final',
            'Rapor sudah final; buka kembali sebelum mengubah catatan.',
          );
        }
        await tx
          .insert(reportCard)
          .values({ schoolId: ctx.schoolId, semesterId, studentId, classId, homeroomNote: note })
          .onConflictDoUpdate({
            target: [reportCard.semesterId, reportCard.studentId],
            set: { homeroomNote: note, classId, updatedAt: new Date() },
          });
        await audit(tx, ctx, 'report_card.note', 'report_card', studentId, { semesterId });
        return { ok: true as const, note };
      });
    },
  );

  /* ---------- Kehadiran rapor isian tangan ---------- */

  const days = z.number().int().min(0).max(366);
  app.put(
    '/v1/report-cards/attendance',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Ubah jumlah sakit, izin, dan tanpa keterangan di rapor',
        description:
          'Izin: `report_card:read`, dan pemegang `report_card:manage` atau wali kelas murid itu (selain itu 403). ' +
          'Untuk sekolah yang absensi hariannya belum berjalan baik: `attendance` menggantikan jumlah sakit, izin, dan ' +
          'tanpa keterangan hasil hitungan absensi di rapor dan leger (terlambat tetap dari absensi). `attendance` null ' +
          'kembali ke hitungan absensi. Ditolak 409 `report_final` bila rapor sudah final (buka kembali dulu). 404 ' +
          '`not_found` bila murid tidak terdaftar di kelas pada tahun ajaran semester itu.',
        headers: schoolHeader,
        body: z.object({
          semesterId: z.uuid(),
          studentId: z.uuid(),
          attendance: z.object({ sick: days, excused: days, absent: days }).nullable(),
        }),
        response: {
          200: z.object({
            ok: z.literal(true),
            attendance: z.object({ sick: z.number(), excused: z.number(), absent: z.number() }).nullable(),
          }),
          400: errorSchema,
          404: errorSchema,
          409: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { semesterId, studentId, attendance } = request.body;
      return tenant(request, async (tx) => {
        const sem = await requireSemester(tx, semesterId);
        const { row, classId } = await resolveStudent(tx, sem, studentId);
        const { cls } = await requireSemesterClass(tx, sem.id, classId);
        if (!(await canWriteClass(tx, ctx, cls.homeroomTeacherId))) throw notAllowed();
        if (row?.status === 'final') {
          throw new HttpError(
            409,
            'report_final',
            'Rapor sudah final; buka kembali sebelum mengubah kehadiran.',
          );
        }
        const set = {
          attendanceSick: attendance?.sick ?? null,
          attendanceExcused: attendance?.excused ?? null,
          attendanceAbsent: attendance?.absent ?? null,
        };
        await tx
          .insert(reportCard)
          .values({ schoolId: ctx.schoolId, semesterId, studentId, classId, ...set })
          .onConflictDoUpdate({
            target: [reportCard.semesterId, reportCard.studentId],
            set: { ...set, classId, updatedAt: new Date() },
          });
        await audit(tx, ctx, 'report_card.attendance', 'report_card', studentId, { semesterId, attendance });
        return { ok: true as const, attendance };
      });
    },
  );

  /* ---------- Catatan kokurikuler dan perkembangan (bagian v2) ---------- */

  app.put(
    '/v1/report-cards/sections',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Simpan deskripsi kokurikuler dan catatan perkembangan',
        description:
          'Izin: `report_card:read`, dan pemegang `report_card:manage` atau wali kelas murid itu (selain itu 403). ' +
          '`cocurricularNote` (deskripsi kokurikuler) dan `developmentNote` (catatan perkembangan Fase A, tampil di mode ' +
          'deskriptif) maksimal 1.000 karakter; dihilangkan = tidak berubah, null atau teks kosong menghapus. Setidaknya ' +
          'satu harus ada (400 galat validasi). Bila terisi, rapor murid itu berversi snapshot 2 saat difinalkan. Ditolak ' +
          '409 `report_final` bila rapor murid itu sudah final (buka kembali dulu). 404 `not_found` bila murid tidak ' +
          'terdaftar di kelas pada tahun ajaran semester itu.',
        headers: schoolHeader,
        body: z
          .object({
            semesterId: z.uuid(),
            studentId: z.uuid(),
            cocurricularNote: sectionText,
            developmentNote: sectionText,
          })
          .refine((b) => b.cocurricularNote !== undefined || b.developmentNote !== undefined, {
            message: 'Isi cocurricularNote atau developmentNote.',
          }),
        response: {
          200: z.object({
            ok: z.literal(true),
            cocurricularNote: z.string().nullable(),
            developmentNote: z.string().nullable(),
          }),
          400: errorSchema,
          404: errorSchema,
          409: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { semesterId, studentId, cocurricularNote, developmentNote } = request.body;
      return tenant(request, async (tx) => {
        const sem = await requireSemester(tx, semesterId);
        const { classId } = await resolveStudent(tx, sem, studentId);
        const { cls } = await requireSemesterClass(tx, sem.id, classId);
        if (!(await canWriteClass(tx, ctx, cls.homeroomTeacherId))) throw notAllowed();
        await assertStudentsReportNotFinal(tx, semesterId, [studentId]);
        const fields = {
          ...(cocurricularNote !== undefined ? { cocurricularNote } : {}),
          ...(developmentNote !== undefined ? { developmentNote } : {}),
        };
        const [row] = await tx
          .insert(reportCardSection)
          .values({ schoolId: ctx.schoolId, semesterId, studentId, updatedBy: ctx.userId, ...fields })
          .onConflictDoUpdate({
            target: [reportCardSection.semesterId, reportCardSection.studentId],
            set: { ...fields, updatedBy: ctx.userId, updatedAt: new Date() },
          })
          .returning({ c: reportCardSection.cocurricularNote, d: reportCardSection.developmentNote });
        await audit(tx, ctx, 'report_card.sections', 'report_card', studentId, {
          semesterId,
          ...(cocurricularNote !== undefined ? { cocurricular: cocurricularNote !== null } : {}),
          ...(developmentNote !== undefined ? { development: developmentNote !== null } : {}),
        });
        return { ok: true as const, cocurricularNote: row?.c ?? null, developmentNote: row?.d ?? null };
      });
    },
  );

  /* ---------- Finalisasi ---------- */

  app.post(
    '/v1/report-cards/finalize',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Finalkan rapor satu kelas',
        description:
          'Izin: `report_card:read`, dan pemegang `report_card:manage` atau wali kelas kelas itu (selain itu 403). ' +
          'Membuat atau menimpa rapor semua murid aktif dan lulusan kelas (tahun ajaran kelas itu): dokumen rapor dibekukan sebagai snapshot dan status ' +
          'menjadi `final`. Bila ada murid yang belum punya nilai akhir pada sebagian mapel (atau kelas belum punya ' +
          'penilaian sama sekali) dan `force` bukan true, ditolak 409 `grades_incomplete` dengan jumlah murid pada ' +
          'pesan. Setiap finalisasi tersimpan di riwayat snapshot (`report_card_snapshot`), jadi snapshot lama tidak ' +
          'hilang bila rapor dibuka kembali. Finalisasi kelas pertama pada sebuah semester lebih dulu membekukan konfigurasi ' +
          'nilai semester itu (KKM, batas predikat, mode, komponen berbobot, dan KKTP) ke `semester_grading_config` sebelum dokumen ' +
          'dihitung, dan menunggu penulisan konfigurasi yang sedang berjalan (kunci per sekolah). Semester/kelas harus milik ' +
          'sekolah ini dan satu tahun ajaran (400 `invalid_reference`). Tiap murid memakai bagian v2 hanya bila punya ' +
          'deskripsi kokurikuler/perkembangan, deskripsi manual mapel, atau tingkat kelasnya bermode deskriptif: snapshot dan ' +
          '`schema_version` murid itu menjadi 2; murid lain (juga di kelas yang sama) tetap v1 persis. Mode deskriptif ' +
          '(`school_level.report_mode`): kelengkapan = setiap mapel punya deskripsi manual (bukan nilai akhir; angka tetap dihitung ' +
          'dan disimpan) dan pesan `grades_incomplete` menyebut "deskripsi"; deskripsi manual atau otomatis dari TP sama-sama ' +
          'memenuhinya. Deskripsi capaian tiap mapel dibekukan dalam bentuk teks efektif: manual (`descriptionSource: manual`) ' +
          '> otomatis dari TP berstatus murid itu (`objectives`, memakai pengaturan narasi sekolah, plus ringkasan ' +
          '`subjects[].objectives`) > menurut predikat (v1 persis). Murid yang punya TP berstatus di suatu mapel berversi ' +
          'snapshot 2. `staleNarratives` (hanya bila > 0) = jumlah deskripsi manual yang teks otomatisnya sudah berubah sejak ' +
          'disunting; hanya peringatan, finalisasi tetap berjalan dan memakai teks manual.',
        headers: schoolHeader,
        body: z.object({
          semesterId: z.uuid(),
          classId: z.uuid(),
          force: z.boolean().default(false).describe('Finalkan walau nilai ada yang belum lengkap'),
        }),
        response: {
          200: z.object({
            finalized: z.number().int(),
            staleNarratives: z
              .number()
              .int()
              .optional()
              .describe(
                'Hanya bila > 0: jumlah deskripsi manual yang teks otomatisnya berubah sejak disunting (peringatan, tidak memblokir)',
              ),
          }),
          400: errorSchema,
          409: errorSchema,
          ...guarded,
        },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { semesterId, classId, force } = request.body;
      return tenant(request, async (tx) => {
        const { sem, cls } = await requireSemesterClass(tx, semesterId, classId);
        if (!(await canWriteClass(tx, ctx, cls.homeroomTeacherId))) throw notAllowed();
        await ensureSemesterFrozen(tx, ctx, semesterId, 'finalize');
        const c = await loadClassContext(tx, sem, cls);
        const extras = await loadReportExtras(tx, c);
        const notes = await loadSectionNotes(tx, semesterId);
        const descriptive = extras.reportMode === 'descriptive';
        const incomplete = c.roster.filter((s) => {
          const { subjectsGraded, subjectsTotal } = completenessOf(c, extras, s.id);
          return subjectsTotal === 0 || subjectsGraded < subjectsTotal;
        });
        if (incomplete.length > 0 && !force) {
          throw new HttpError(
            409,
            'grades_incomplete',
            descriptive
              ? `${incomplete.length} murid belum punya deskripsi capaian pada sebagian mata pelajaran. ` +
                  'Lengkapi deskripsinya atau finalkan dengan force.'
              : `${incomplete.length} murid belum punya nilai akhir pada sebagian mata pelajaran. ` +
                  'Lengkapi nilainya atau finalkan dengan force.',
          );
        }
        const staleNarratives = countStaleNarratives(
          c,
          extras,
          c.roster.map((s) => s.id),
        );
        const [stuRows, existing] = await Promise.all([
          tx
            .select({ id: student.id, name: student.name, nis: student.nis, nisn: student.nisn })
            .from(student)
            .where(
              inArray(
                student.id,
                c.roster.map((s) => s.id),
              ),
            ),
          c.roster.length
            ? tx
                .select({ studentId: reportCard.studentId, note: reportCard.homeroomNote })
                .from(reportCard)
                .where(eq(reportCard.semesterId, semesterId))
            : [],
        ]);
        const now = new Date();
        const history: (typeof reportCardSnapshot.$inferInsert)[] = [];
        const lastVersion = await latestSnapshotVersions(tx, semesterId);
        for (const s of c.roster) {
          const stu = stuRows.find((r) => r.id === s.id);
          if (!stu) continue;
          const prior = existing.find((r) => r.studentId === s.id);
          const note = prior?.note ?? null;
          const doc: ReportDocumentV2 = {
            ...(await buildDocument(tx, c, stu, note, {
              reportMode: extras.reportMode,
              narratives: extras.narratives.get(s.id),
              objectives: extras.objectives.get(s.id),
              ...notes.get(s.id),
            })),
            status: 'final',
            generatedAt: now.toISOString(),
          };
          // Snapshot berversi 2 HANYA bila dokumen ini memakai minimal satu bagian v2 (sparse); selain itu persis v1.
          const schemaVersion = reportDocumentSchemaVersion(doc);
          await tx
            .insert(reportCard)
            .values({
              schoolId: ctx.schoolId,
              semesterId,
              studentId: s.id,
              classId,
              homeroomNote: note,
              status: 'final',
              finalizedAt: now,
              finalizedBy: ctx.userId,
              snapshot: doc,
              schemaVersion,
            })
            .onConflictDoUpdate({
              target: [reportCard.semesterId, reportCard.studentId],
              set: {
                classId,
                status: 'final',
                finalizedAt: now,
                finalizedBy: ctx.userId,
                snapshot: doc,
                schemaVersion,
                updatedAt: now,
              },
            });
          history.push({
            schoolId: ctx.schoolId,
            semesterId,
            studentId: s.id,
            classId,
            version: (lastVersion.get(s.id) ?? 0) + 1,
            kind: 'finalized',
            schemaVersion,
            snapshot: doc,
            actorId: ctx.userId,
          });
        }
        if (history.length > 0) await tx.insert(reportCardSnapshot).values(history);
        await notifyReportCards(tx, ctx.schoolId, {
          semesterId,
          semesterName: sem.name,
          className: cls.name,
          schoolName: c.schoolName,
          students: stuRows.map((s) => ({ id: s.id, name: s.name })),
        });
        await audit(tx, ctx, 'report_card.finalize', 'class', classId, {
          semesterId,
          count: c.roster.length,
          force,
          incomplete: incomplete.length,
          ...(staleNarratives > 0 ? { staleNarratives } : {}),
        });
        return { finalized: c.roster.length, ...(staleNarratives > 0 ? { staleNarratives } : {}) };
      });
    },
  );

  app.post(
    '/v1/report-cards/reopen',
    {
      onRequest: [requirePermission('report_card:manage'), requireModule(MODULE)],
      schema: {
        tags: tag,
        summary: 'Buka kembali rapor satu kelas',
        description:
          'Izin: `report_card:manage`; modul `grades`. Mengembalikan rapor final kelas itu ke draft dan membuang ' +
          'snapshot aktifnya (snapshot yang pernah difinalkan tetap tersimpan di riwayat); catatan wali kelas tetap. Salinan beku konfigurasi nilai ' +
          'semester itu tidak dihapus: draf dan finalisasi ulang memakai aturan hitung yang sama, jadi hanya perubahan skor, absensi, ' +
          'atau catatan yang tampak. ' +
          '`reopened` = jumlah rapor yang dibuka. Semester/kelas harus milik sekolah ini dan satu tahun ajaran ' +
          '(400 `invalid_reference`).',
        headers: schoolHeader,
        body: z.object({ semesterId: z.uuid(), classId: z.uuid() }),
        response: { 200: z.object({ reopened: z.number().int() }), 400: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { semesterId, classId } = request.body;
      return tenant(request, async (tx) => {
        await requireSemesterClass(tx, semesterId, classId);
        const toReopen = await tx
          .select({ studentId: reportCard.studentId })
          .from(reportCard)
          .where(
            and(
              eq(reportCard.semesterId, semesterId),
              eq(reportCard.classId, classId),
              eq(reportCard.status, 'final'),
            ),
          );
        const lastVersion = await latestSnapshotVersions(tx, semesterId);
        if (toReopen.length > 0) {
          await tx.insert(reportCardSnapshot).values(
            toReopen.map((r) => ({
              schoolId: ctx.schoolId,
              semesterId,
              studentId: r.studentId,
              classId,
              version: (lastVersion.get(r.studentId) ?? 0) + 1,
              kind: 'reopened' as const,
              actorId: ctx.userId,
            })),
          );
        }
        const rows = await tx
          .update(reportCard)
          .set({
            status: 'draft',
            finalizedAt: null,
            finalizedBy: null,
            snapshot: null,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(reportCard.semesterId, semesterId),
              eq(reportCard.classId, classId),
              eq(reportCard.status, 'final'),
            ),
          )
          .returning({ id: reportCard.id });
        await audit(tx, ctx, 'report_card.reopen', 'class', classId, { semesterId, count: rows.length });
        return { reopened: rows.length };
      });
    },
  );
}
