import { ASSESSMENT_TECHNIQUES, EXAM_DEFAULT_TECHNIQUE, validateAssessmentTags } from '@edusync/contracts';
import {
  academicYear,
  and,
  asc,
  assessment,
  classRoom,
  enrollment,
  eq,
  type exam,
  examAnswer,
  examAttempt,
  examQuestion,
  gradeComponent,
  inArray,
  type QuestionOption,
  scoreRemedialAttempt,
  score as scoreTable,
  semester,
  student,
  type Tx,
  teacher,
  withTenant,
} from '@edusync/db';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { rosterStudentStatus } from '../attendance-lib';
import { examOrThrow, guardSubject } from '../exam-lib';
import { assertComponentInSemester, effectiveComponent } from '../grading-config-lib';
import { errorSchema, HttpError } from '../http-error';
import { requireModule, requirePermission, type TenantContext } from '../identity/guards';
import { assertClassesReportNotFinal } from '../report-lock-lib';
import { takersOf, takes } from '../subject-roster-lib';
import { audit, guarded, idParams, schoolHeader } from './helpers';

const tag = ['Exams'];
const readGate = [requirePermission('exam:read'), requireModule('exams')];
const writeGate = [requirePermission('exam:author'), requireModule('exams')];

const invalidRef = (message: string) => new HttpError(400, 'invalid_reference', message);
const round2 = (n: number) => Math.round(n * 100) / 100;

const answerCell = z.object({
  answer: z.string().nullable(),
  score: z.number().nullable(),
});
const sheetSchema = z.object({
  examId: z.uuid(),
  maxTotal: z.number(),
  questions: z.array(
    z.object({
      id: z.uuid(),
      sort: z.number().int(),
      type: z.enum(['mcq', 'essay']),
      points: z.number().int(),
      /** Kunci pilihan ganda (huruf); null untuk esai. */
      key: z.string().nullable(),
      optionKeys: z.array(z.string()),
    }),
  ),
  students: z.array(
    z.object({
      studentId: z.uuid(),
      name: z.string(),
      nis: z.string().nullable(),
      classId: z.uuid(),
      className: z.string(),
      studentStatus: z
        .enum(['active', 'graduated'])
        .optional()
        .describe(
          'Status murid; `graduated` = lulusan yang hanya tampil untuk dibaca (tidak dapat diisi atau diubah)',
        ),
      entered: z.boolean().describe('Sudah ada data hasil untuk murid ini'),
      absent: z.boolean(),
      answers: z.record(z.string(), answerCell).describe('Kunci = id soal ujian'),
      total: z.number().describe('Jumlah skor yang sudah terisi'),
      percent: z
        .number()
        .nullable()
        .describe('total / maxTotal x 100; null bila belum ada data atau tidak hadir'),
      essayPending: z.boolean().describe('Ada esai yang belum diberi skor'),
      startedAt: z.string().nullable().describe('CBT: waktu mulai; null untuk ujian kertas'),
      submittedAt: z.string().nullable().describe('CBT: waktu dikumpulkan; null bila belum'),
      blurCount: z.number().int().describe('CBT: berapa kali murid meninggalkan tab ujian'),
    }),
  ),
});

const recordsBody = z.object({
  records: z
    .array(
      z.object({
        studentId: z.uuid(),
        absent: z.boolean().default(false),
        answers: z
          .array(
            z.object({
              questionId: z.uuid(),
              answer: z.string().trim().max(10).nullish(),
              score: z.number().min(0).max(100_000).nullish(),
            }),
          )
          .max(500)
          .default([]),
      }),
    )
    .min(1)
    .max(500),
});

/** Hasil ujian: input jawaban dan skor siswa (kertas), lalu kirim ke buku nilai (modul `exams` + `grades`). */
export async function examScoreRoutes(instance: FastifyInstance) {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const tenant = <T>(request: { ctx?: TenantContext; server: FastifyInstance }, fn: (tx: Tx) => Promise<T>) =>
    withTenant(request.server.tenantDb, [(request.ctx as TenantContext).schoolId], fn);

  /**
   * Peserta ujian menurut pendaftaran pada tahun ajaran semester ujian. `historical` (jalur baca) memuat siswa aktif dan
   * lulusan (`graduated`) yang terdaftar pada tahun itu, supaya lembar nilai tahun lampau tetap utuh setelah kenaikan
   * kelas; jalur tulis memakai hanya siswa aktif. Siswa pindah/keluar tidak pernah ikut.
   */
  async function roster(tx: Tx, ex: typeof exam.$inferSelect, historical = false) {
    if (ex.classIds.length === 0) return [];
    const [sem] = await tx
      .select({ yearId: semester.academicYearId })
      .from(semester)
      .where(eq(semester.id, ex.semesterId));
    if (!sem) return [];
    return tx
      .select({
        studentId: student.id,
        name: student.name,
        nis: student.nis,
        classId: classRoom.id,
        className: classRoom.name,
        studentStatus: student.status,
      })
      .from(enrollment)
      .innerJoin(student, eq(student.id, enrollment.studentId))
      .innerJoin(classRoom, eq(classRoom.id, enrollment.classId))
      .where(
        and(
          inArray(enrollment.classId, ex.classIds),
          eq(enrollment.academicYearId, sem.yearId),
          historical ? inArray(student.status, ['active', 'graduated']) : eq(student.status, 'active'),
        ),
      )
      .orderBy(asc(classRoom.name), asc(student.name));
  }

  async function sheet(tx: Tx, ex: typeof exam.$inferSelect, historical = false) {
    const qs = await tx
      .select()
      .from(examQuestion)
      .where(eq(examQuestion.examId, ex.id))
      .orderBy(asc(examQuestion.sort), asc(examQuestion.id));
    const people = await roster(tx, ex, historical);
    const attempts = await tx.select().from(examAttempt).where(eq(examAttempt.examId, ex.id));
    const answers = attempts.length
      ? await tx
          .select()
          .from(examAnswer)
          .where(
            inArray(
              examAnswer.attemptId,
              attempts.map((a) => a.id),
            ),
          )
      : [];
    const maxTotal = qs.reduce((n, q) => n + q.points, 0);
    const attemptOf = new Map(attempts.map((a) => [a.studentId, a]));
    const byAttempt = new Map<string, typeof answers>();
    for (const a of answers) byAttempt.set(a.attemptId, [...(byAttempt.get(a.attemptId) ?? []), a]);

    return {
      examId: ex.id,
      maxTotal,
      questions: qs.map((q) => ({
        id: q.id,
        sort: q.sort,
        type: q.type,
        points: q.points,
        key: q.type === 'mcq' ? (q.answer ?? null) : null,
        optionKeys: (q.options as QuestionOption[]).map((o) => o.key),
      })),
      students: people.map((p) => {
        const at = attemptOf.get(p.studentId);
        const rows = at ? (byAttempt.get(at.id) ?? []) : [];
        const cells: Record<string, { answer: string | null; score: number | null }> = {};
        for (const r of rows) cells[r.examQuestionId] = { answer: r.answer, score: r.score };
        const absent = at?.absent ?? false;
        const total = absent ? 0 : round2(rows.reduce((n, r) => n + (r.score ?? 0), 0));
        return {
          ...p,
          studentStatus: rosterStudentStatus(p.studentStatus),
          entered: !!at,
          absent,
          answers: cells,
          total,
          percent: at && !absent && maxTotal > 0 ? round2((total / maxTotal) * 100) : null,
          essayPending: !absent && !!at && qs.some((q) => q.type === 'essay' && cells[q.id]?.score == null),
          startedAt: at?.startedAt?.toISOString() ?? null,
          submittedAt: at?.submittedAt?.toISOString() ?? null,
          blurCount: at?.blurCount ?? 0,
        };
      }),
    };
  }

  app.get(
    '/v1/exams/:id/scoresheet',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Lembar nilai ujian',
        description:
          'Izin: `exam:read`; modul `exams`. Murid kelas peserta (menurut pendaftaran tahun ajaran semester ' +
          'ujian) dengan jawaban dan skor yang sudah dimasukkan, jumlah skor, dan persentase. Lulusan yang punya ' +
          'pendaftaran pada tahun ajaran semester itu ikut tampil (tahun lampau tetap utuh); murid pindah/keluar tidak. ' +
          '404 `not_found` (juga bagi guru yang tidak mengampu mapelnya).',
        headers: schoolHeader,
        params: idParams,
        response: { 200: sheetSchema, 404: errorSchema, ...guarded },
      },
    },
    async (request) =>
      tenant(request, async (tx) =>
        sheet(tx, await examOrThrow(tx, request.ctx as TenantContext, request.params.id, false), true),
      ),
  );

  app.put(
    '/v1/exams/:id/scoresheet',
    {
      onRequest: writeGate,
      schema: {
        tags: tag,
        summary: 'Simpan hasil ujian murid',
        description:
          'Izin: `exam:author`; modul `exams`; guru hanya untuk mapel yang ia ampu (403). Per murid: `absent` ' +
          '(tidak hadir: nilai 0/kosong, jawaban tersimpan dan kembali dihitung bila tanda dilepas) dan `answers`. Pilihan ganda: `answer` = huruf opsi atau kosong; skor ' +
          'dihitung otomatis (benar = poin soal, selain itu 0) dan `score` kiriman diabaikan. Esai: `score` 0 sampai poin ' +
          'soal (kosong = belum dinilai). Soal yang tidak disebut tidak berubah. Murid di luar kelas peserta (lulusan tidak bisa diisi; hanya murid aktif), soal ' +
          'di luar ujian, huruf di luar opsi, atau skor di luar rentang: 400 `invalid_reference`/`validation`. Ditolak ' +
          '409 `report_final` bila hasil ujian sudah dikirim ke buku nilai kelas yang rapornya final.',
        headers: schoolHeader,
        params: idParams,
        body: recordsBody,
        response: { 200: sheetSchema, 400: errorSchema, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const ex = await examOrThrow(tx, ctx, request.params.id, true);
        // Hasil yang sudah dikirim ke buku nilai kelas yang rapornya final tidak boleh berubah diam-diam.
        const pushed = await tx
          .select({ classId: assessment.classId })
          .from(assessment)
          .where(eq(assessment.examId, ex.id));
        await assertClassesReportNotFinal(
          tx,
          ex.semesterId,
          pushed.map((r) => r.classId),
        );
        const qs = await tx.select().from(examQuestion).where(eq(examQuestion.examId, ex.id));
        const qById = new Map(qs.map((q) => [q.id, q]));
        const allowed = new Set((await roster(tx, ex)).map((p) => p.studentId));

        for (const rec of request.body.records) {
          if (!allowed.has(rec.studentId)) throw invalidRef('Ada murid yang bukan peserta ujian ini.');
          for (const a of rec.answers) {
            const q = qById.get(a.questionId);
            if (!q) throw invalidRef('Ada soal yang bukan bagian dari ujian ini.');
            if (q.type === 'mcq') {
              const keys = (q.options as QuestionOption[]).map((o) => o.key.toUpperCase());
              if (a.answer && !keys.includes(a.answer.toUpperCase())) {
                throw new HttpError(400, 'validation', `Pilihan ${a.answer} tidak ada pada soal.`);
              }
            } else if (a.score != null && a.score > q.points) {
              throw new HttpError(400, 'validation', `Skor esai maksimal ${q.points}.`);
            }
          }
        }

        const now = new Date();
        for (const rec of request.body.records) {
          const [at] = await tx
            .insert(examAttempt)
            .values({
              schoolId: ctx.schoolId,
              examId: ex.id,
              studentId: rec.studentId,
              absent: rec.absent,
              updatedBy: ctx.userId,
            })
            .onConflictDoUpdate({
              target: [examAttempt.examId, examAttempt.studentId],
              set: { absent: rec.absent, updatedBy: ctx.userId, updatedAt: now },
            })
            .returning({ id: examAttempt.id });
          // Tidak hadir hanya menandai; jawaban (terutama CBT) disimpan supaya tanda yang keliru bisa dilepas lagi.
          if (rec.absent) continue;
          for (const a of rec.answers) {
            const q = qById.get(a.questionId) as NonNullable<ReturnType<typeof qById.get>>;
            // Esai: teks jawaban dari CBT dipertahankan; hanya skornya yang diatur guru di sini.
            const answer = q.type === 'mcq' ? a.answer?.toUpperCase() || null : null;
            const value =
              q.type === 'mcq'
                ? answer && answer === q.answer?.toUpperCase()
                  ? q.points
                  : 0
                : (a.score ?? null);
            await tx
              .insert(examAnswer)
              .values({
                schoolId: ctx.schoolId,
                attemptId: at!.id,
                examQuestionId: q.id,
                answer,
                score: value,
              })
              .onConflictDoUpdate({
                target: [examAnswer.attemptId, examAnswer.examQuestionId],
                set: q.type === 'mcq' ? { answer, score: value } : { score: value },
              });
          }
        }
        await audit(tx, ctx, 'exam.scores_save', 'exam', ex.id, { students: request.body.records.length });
        return sheet(tx, ex, true);
      });
    },
  );

  app.post(
    '/v1/exams/:id/grades',
    {
      onRequest: [requirePermission('exam:author'), requireModule('exams'), requireModule('grades')],
      schema: {
        tags: tag,
        summary: 'Kirim hasil ujian ke buku nilai',
        description:
          'Izin: `exam:author`; modul `exams` dan `grades`; guru hanya untuk mapel yang ia ampu (403). Membuat atau ' +
          'memperbarui satu penilaian per kelas peserta pada komponen `componentId` (skala 100 = jumlah skor / total ' +
          'poin x 100, dua desimal) dan mengisi skor murid yang sudah punya data; murid tidak hadir diberi skor kosong. ' +
          'Bila rombel menandai mapel ujian ini hanya diikuti murid yang memilih, hanya murid yang mengambil mapel itu pada ' +
          'semester ujian yang diberi skor; yang lain dilewati dan jumlahnya ada di `skippedNotTaking` (hanya bila ada). ' +
          'Dipanggil ulang menimpa penilaian yang sama (tidak ganda). Ujian tanpa soal: 400 `no_questions`; ' +
          'komponen tidak ada: 400 `invalid_reference`. Bila ada murid hadir dengan esai yang belum dinilai, ditolak 409 ' +
          '`essay_pending` kecuali `allowPending` = true (esai itu dihitung 0). Ditolak 409 `assessment_locked` bila penilaian hasil ujian ini di salah satu kelas sudah dikunci. Ditolak 409 `report_final` bila rapor ' +
          'salah satu kelas peserta pada semester ujian sudah final. Ditolak 409 `component_not_in_semester` bila konfigurasi nilai ' +
          'semester ujian sudah dibekukan dan komponennya tidak ada di salinan beku. Kategori komponen menentukan kategori penilaian: ' +
          'dorong ke komponen formatif membuat penilaian formatif yang TIDAK masuk nilai akhir. `technique` (bawaan `test`) dipakai ' +
          'hanya saat penilaian pertama kali dibuat; dorong ulang tidak menyentuh `technique`, `purpose`, `summativeScope`, ' +
          'atau kaitan tujuan pembelajaran (TP, `PUT /v1/assessments/{id}/objectives`) yang sudah diatur guru; kaitan TP bertahan walau nilai didorong ulang. Dorong ulang hanya mengubah skor ASLI; percobaan remedial (`POST /v1/assessments/{id}/remedial-attempts`) tidak tersentuh, dan audit mencatat jumlah skor yang berubah (`scoresChanged`) serta percobaan yang dipertahankan (`remedialAttemptsKept`). Bila komponen diganti ke kategori yang tidak cocok dengan tanda penilaian ' +
          '(mis. `purpose` `initial` ke komponen sumatif) ditolak 400 `initial_requires_formative` atau ' +
          '`scope_requires_summative`.',
        headers: schoolHeader,
        params: idParams,
        body: z.object({
          componentId: z.uuid(),
          date: z.iso.date().optional(),
          allowPending: z.boolean().default(false),
          technique: z
            .enum(ASSESSMENT_TECHNIQUES)
            .optional()
            .describe('Teknik asesmen penilaian baru (bawaan `test`); diabaikan bila penilaian sudah ada'),
        }),
        response: {
          200: z.object({
            assessments: z.number().int(),
            scores: z.number().int(),
            skippedNotTaking: z
              .number()
              .int()
              .optional()
              .describe('Murid yang dilewati karena tidak mengambil mapel ujian (hanya bila ada)'),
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
      return tenant(request, async (tx) => {
        const ex = await examOrThrow(tx, ctx, request.params.id, true);
        const [comp] = await tx
          .select({ id: gradeComponent.id })
          .from(gradeComponent)
          .where(eq(gradeComponent.id, request.body.componentId));
        if (!comp) throw invalidRef('Komponen nilai tidak ditemukan.');
        const data = await sheet(tx, ex);
        await assertClassesReportNotFinal(
          tx,
          ex.semesterId,
          data.students.map((s) => s.classId),
        );
        await assertComponentInSemester(tx, ex.semesterId, comp.id);
        if (data.maxTotal <= 0) throw new HttpError(400, 'no_questions', 'Ujian belum memiliki soal.');
        const pending = data.students.filter((s) => s.entered && !s.absent && s.essayPending).length;
        if (pending > 0 && !request.body.allowPending) {
          throw new HttpError(409, 'essay_pending', `${pending} murid masih punya esai yang belum dinilai.`);
        }
        const [me] = await tx
          .select({ id: teacher.id })
          .from(teacher)
          .where(eq(teacher.memberId, ctx.memberId));
        const date = request.body.date ?? ex.examDate ?? new Date().toISOString().slice(0, 10);

        let scores = 0;
        let skippedNotTaking = 0;
        // R13: dorong ulang hanya mengubah skor ASLI; percobaan remedial (tabel terpisah) tetap. Jumlah skor yang berubah dan
        // percobaan yang dipertahankan dicatat di audit.
        let changed = 0;
        const classIds = [...new Set(data.students.map((s) => s.classId))];
        for (const classId of classIds) {
          const values = {
            semesterId: ex.semesterId,
            subjectId: ex.subjectId,
            componentId: comp.id,
            teacherId: me?.id ?? null,
            title: ex.title,
            date,
            maxScore: 100,
          };
          const [existing] = await tx
            .select({
              id: assessment.id,
              purpose: assessment.purpose,
              summativeScope: assessment.summativeScope,
              lockedAt: assessment.lockedAt,
            })
            .from(assessment)
            .where(and(eq(assessment.examId, ex.id), eq(assessment.classId, classId)));
          if (existing?.lockedAt) {
            throw new HttpError(
              409,
              'assessment_locked',
              'Nilai penilaian hasil ujian ini dikunci. Buka kunci dulu untuk mengirim ulang.',
            );
          }
          if (existing) {
            // Tanda yang sudah diatur guru dipertahankan; komponen baru tidak boleh bertentangan dengannya.
            const eff = await effectiveComponent(tx, ex.semesterId, comp.id);
            const err = eff ? validateAssessmentTags(existing, eff.category) : null;
            if (err) throw new HttpError(400, err.code, err.message);
          }
          const assessmentId = existing
            ? existing.id
            : (
                await tx
                  .insert(assessment)
                  .values({
                    ...values,
                    schoolId: ctx.schoolId,
                    classId,
                    examId: ex.id,
                    technique: request.body.technique ?? EXAM_DEFAULT_TECHNIQUE,
                  })
                  .returning({ id: assessment.id })
              )[0]!.id;
          if (existing) await tx.update(assessment).set(values).where(eq(assessment.id, existing.id));

          const before = new Map(
            (
              await tx
                .select({ studentId: scoreTable.studentId, value: scoreTable.value })
                .from(scoreTable)
                .where(eq(scoreTable.assessmentId, assessmentId))
            ).map((r) => [r.studentId, r.value]),
          );
          // Mapel pilihan (3B.2): hanya murid yang mengambil mapel ujian ini pada semester ujian yang diberi skor.
          const takers = await takersOf(tx, {
            classId,
            semesterId: ex.semesterId,
            subjectIds: [ex.subjectId],
          });
          for (const s of data.students.filter((x) => x.classId === classId && x.entered)) {
            if (!takes(takers, ex.subjectId, s.studentId)) {
              skippedNotTaking += 1;
              continue;
            }
            const value = s.absent ? null : round2((s.total / data.maxTotal) * 100);
            if (existing && (before.get(s.studentId) ?? null) !== value) changed += 1;
            await tx
              .insert(scoreTable)
              .values({
                schoolId: ctx.schoolId,
                assessmentId,
                studentId: s.studentId,
                value,
                updatedBy: ctx.userId,
              })
              .onConflictDoUpdate({
                target: [scoreTable.assessmentId, scoreTable.studentId],
                set: { value, updatedBy: ctx.userId, updatedAt: new Date() },
              });
            scores += 1;
          }
        }
        const kept = classIds.length
          ? (
              await tx
                .select({ id: scoreRemedialAttempt.id })
                .from(scoreRemedialAttempt)
                .innerJoin(assessment, eq(assessment.id, scoreRemedialAttempt.assessmentId))
                .where(eq(assessment.examId, ex.id))
            ).length
          : 0;
        await audit(tx, ctx, 'exam.grades_push', 'exam', ex.id, {
          assessments: classIds.length,
          scores,
          ...(changed > 0 ? { scoresChanged: changed } : {}),
          ...(kept > 0 ? { remedialAttemptsKept: kept } : {}),
        });
        return {
          assessments: classIds.length,
          scores,
          ...(skippedNotTaking > 0 ? { skippedNotTaking } : {}),
        };
      });
    },
  );
}
