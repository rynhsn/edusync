import {
  academicYear,
  assessment,
  assessmentObjective,
  assignRoles,
  auditLog,
  classRoom,
  enrollment,
  entitlement,
  eq,
  foundation,
  freezeSemesterGradingConfig,
  gradeComponent,
  learningObjective,
  learningOutcome,
  member,
  reportCard,
  school,
  score,
  scoreRemedialAttempt,
  seedSchoolRoles,
  semester,
  semesterGradingConfig,
  sql,
  student,
  subject,
  subscription,
  teacher,
  teachingAssignment,
  user,
} from '@edusync/db';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { loadEnv } from './env';

try {
  process.loadEnvFile(new URL('../../../.env', import.meta.url));
} catch {
  // CI mengisi variabel langsung.
}

const run = Math.random().toString(36).slice(2, 8);
const password = 'kata-sandi-uji-12345';
const origin = 'http://localhost:3000';

let app: Awaited<ReturnType<typeof buildApp>>;
let foundationId = '';
let schoolId = '';
let semesterId = '';
let classA = '';
let classB = '';
let mtkId = '';
let bindId = '';
let componentId = '';
let adminCookie = '';
let mtkTeacherCookie = '';
let bindTeacherCookie = '';
let principalCookie = '';
const students: Record<string, string> = {};
const userIds: string[] = [];

async function join(label: string, roles: string[]) {
  const email = `${label}-${run}@example.test`;
  const res = await app.auth.api.signUpEmail({ body: { name: label, email, password } });
  userIds.push(res.user.id);
  const [m] = await app.platformDb.insert(member).values({ userId: res.user.id, schoolId }).returning();
  await assignRoles(app.platformDb, m!.id, schoolId, roles);
  const login = await app.inject({
    method: 'POST',
    url: '/api/auth/sign-in/email',
    headers: { origin, 'content-type': 'application/json' },
    payload: { email, password },
  });
  return { cookie: login.cookies.map((c) => `${c.name}=${c.value}`).join('; '), memberId: m!.id };
}

const call = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, cookie: string, payload?: object) =>
  app.inject({
    method,
    url,
    headers: {
      cookie,
      'x-school-id': schoolId,
      origin,
      ...(payload ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload ? { payload } : {}),
  });

const mcq = (body: string, answer: string, points = 2) => ({
  subjectId: mtkId,
  type: 'mcq',
  body,
  options: [
    { key: 'A', text: 'satu' },
    { key: 'B', text: 'dua' },
    { key: 'C', text: 'tiga' },
  ],
  answer,
  points,
});

/** Ujian dengan dua pilihan ganda (kunci B dan C, masing-masing 2) dan satu esai (poin 6): total 10. */
async function makeExam(over: Record<string, unknown> = {}) {
  const ex = (
    await call('POST', '/v1/exams', adminCookie, {
      title: 'Uji nilai',
      semesterId,
      subjectId: mtkId,
      classIds: [classA, classB],
      mode: 'paper',
      examDate: '2026-12-08',
      ...over,
    })
  ).json();
  const q1 = (await call('POST', '/v1/exam/questions', adminCookie, mcq('Satu', 'B'))).json();
  const q2 = (await call('POST', '/v1/exam/questions', adminCookie, mcq('Dua', 'C'))).json();
  const q3 = (
    await call('POST', '/v1/exam/questions', adminCookie, {
      subjectId: mtkId,
      type: 'essay',
      body: 'Uraikan',
      points: 6,
    })
  ).json();
  const full = (
    await call('POST', `/v1/exams/${ex.id}/questions`, adminCookie, { questionIds: [q1.id, q2.id, q3.id] })
  ).json();
  const ids = full.questions.map((q: { id: string }) => q.id) as string[];
  return { id: ex.id as string, q: ids as [string, string, string] };
}

beforeAll(async () => {
  app = await buildApp(
    loadEnv({ ...process.env, NODE_ENV: 'test', PAYMENT_PROVIDER: 'dev', MIDTRANS_SERVER_KEY: '' }),
  );
  await app.ready();
  const db = app.platformDb;
  const [f] = await db
    .insert(foundation)
    .values({ name: 'Yayasan Nilai', slug: `ynl-${run}` })
    .returning();
  foundationId = f!.id;
  const [sub] = await db
    .insert(subscription)
    .values({
      foundationId,
      period: 'monthly',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000),
    })
    .returning();
  const [s] = await db
    .insert(school)
    .values({ foundationId, slug: `nilai-${run}`, name: 'Sekolah Nilai' })
    .returning();
  schoolId = s!.id;
  await seedSchoolRoles(db, schoolId);
  for (const moduleKey of ['grades', 'exams']) {
    await db
      .insert(entitlement)
      .values({ schoolId, moduleKey, subscriptionId: sub!.id, validUntil: sub!.currentPeriodEnd });
  }
  const [y] = await db
    .insert(academicYear)
    .values({ schoolId, name: '2026/2027', startsOn: '2026-07-13', endsOn: '2027-06-30', isActive: true })
    .returning();
  const [sem] = await db
    .insert(semester)
    .values({
      schoolId,
      academicYearId: y!.id,
      name: 'Ganjil',
      startsOn: '2026-07-13',
      endsOn: '2026-12-19',
      isActive: true,
    })
    .returning();
  semesterId = sem!.id;
  const [ka, kb] = await db
    .insert(classRoom)
    .values([
      { schoolId, academicYearId: y!.id, name: '7 A', level: '7' },
      { schoolId, academicYearId: y!.id, name: '7 B', level: '7' },
    ])
    .returning();
  classA = ka!.id;
  classB = kb!.id;
  const [mtk, bind] = await db
    .insert(subject)
    .values([
      { schoolId, code: 'MTK', name: 'Matematika' },
      { schoolId, code: 'BIN', name: 'Bahasa Indonesia' },
    ])
    .returning();
  mtkId = mtk!.id;
  bindId = bind!.id;
  const [comp] = await db.insert(gradeComponent).values({ schoolId, name: 'ASAS', weight: 40 }).returning();
  componentId = comp!.id;

  const people = [
    ['andi', 'Andi', classA, 'active'],
    ['budi', 'Budi', classA, 'active'],
    ['citra', 'Citra', classB, 'active'],
    ['pindah', 'Dodi Pindah', classA, 'transferred'],
  ] as const;
  for (const [key, name, cls, status] of people) {
    const [st] = await db.insert(student).values({ schoolId, name, gender: 'L', status }).returning();
    students[key] = st!.id;
    await db.insert(enrollment).values({ schoolId, studentId: st!.id, classId: cls, academicYearId: y!.id });
  }

  adminCookie = (await join('admin-nilai', ['school_admin'])).cookie;
  principalCookie = (await join('kepsek-nilai', ['principal'])).cookie;
  const guruMtk = await join('guru-mtk-nilai', ['teacher']);
  mtkTeacherCookie = guruMtk.cookie;
  const guruBin = await join('guru-bin-nilai', ['teacher']);
  bindTeacherCookie = guruBin.cookie;
  const [t1, t2] = await db
    .insert(teacher)
    .values([
      { schoolId, name: 'Guru MTK', memberId: guruMtk.memberId },
      { schoolId, name: 'Guru BIN', memberId: guruBin.memberId },
    ])
    .returning();
  await db.insert(teachingAssignment).values([
    { schoolId, classId: classA, subjectId: mtkId, teacherId: t1!.id },
    { schoolId, classId: classA, subjectId: bindId, teacherId: t2!.id },
  ]);
});

afterAll(async () => {
  const db = app.platformDb;
  for (const table of [
    'audit_log',
    'score_remedial_attempt',
    'score',
    'assessment',
    'exam_answer',
    'exam_attempt',
    'exam_question',
    'exam',
    'question',
    'grade_component',
    'teaching_assignment',
    'teacher',
    'enrollment',
    'student',
    'learning_objective',
    'learning_outcome',
    'subject',
    'class_room',
    'semester',
    'academic_year',
    'member',
    'role',
    'entitlement',
  ]) {
    await db.execute(sql`delete from ${sql.identifier(table)} where school_id = ${schoolId}`);
  }
  await db.delete(school).where(eq(school.id, schoolId));
  await db.execute(sql`delete from subscription where foundation_id = ${foundationId}`);
  await db.delete(foundation).where(eq(foundation.id, foundationId));
  for (const uid of userIds) await db.delete(user).where(eq(user.id, uid));
  await app.close();
});

type Sheet = {
  maxTotal: number;
  students: {
    studentId: string;
    name: string;
    entered: boolean;
    absent: boolean;
    total: number;
    percent: number | null;
    essayPending: boolean;
    answers: Record<string, unknown>;
  }[];
};
const sheetOf = async (id: string, cookie = adminCookie) =>
  (await call('GET', `/v1/exams/${id}/scoresheet`, cookie)).json() as Sheet;
const row = (s: Sheet, key: string) =>
  s.students.find((x) => x.studentId === students[key]) as Sheet['students'][number];

describe('lembar nilai', () => {
  it('memuat siswa aktif kelas peserta saja', async () => {
    const ex = await makeExam();
    const sheet = await sheetOf(ex.id);
    expect(sheet.maxTotal).toBe(10);
    expect(sheet.students.map((s) => s.name)).toEqual(['Andi', 'Budi', 'Citra']);
    expect(sheet.students.every((s) => !s.entered)).toBe(true);
    // Guru mapel lain tidak melihat ujian ini; pembaca tanpa izin tulis boleh membaca.
    expect((await call('GET', `/v1/exams/${ex.id}/scoresheet`, bindTeacherCookie)).statusCode).toBe(404);
    expect((await call('GET', `/v1/exams/${ex.id}/scoresheet`, principalCookie)).statusCode).toBe(200);
  });

  it('pilihan ganda dinilai otomatis, esai dari guru, total dan persen dihitung', async () => {
    const ex = await makeExam();
    const [q1, q2, q3] = ex.q;
    const save = await call('PUT', `/v1/exams/${ex.id}/scoresheet`, mtkTeacherCookie, {
      records: [
        {
          studentId: students.andi,
          answers: [
            { questionId: q1, answer: 'b', score: 99 }, // benar; skor kiriman diabaikan
            { questionId: q2, answer: 'A' }, // salah
            { questionId: q3, score: 4.5 },
          ],
        },
        {
          studentId: students.budi,
          answers: [
            { questionId: q1, answer: 'B' },
            { questionId: q2, answer: 'C' },
          ],
        },
      ],
    });
    expect(save.statusCode, save.body).toBe(200);
    const sheet = save.json() as Sheet;
    expect(row(sheet, 'andi')).toMatchObject({ entered: true, total: 6.5, percent: 65, essayPending: false });
    expect(row(sheet, 'budi')).toMatchObject({ total: 4, percent: 40, essayPending: true });
    expect(row(sheet, 'citra').entered).toBe(false);

    // Soal yang tidak disebut tidak berubah: hanya esai Budi diisi.
    const again = (
      await call('PUT', `/v1/exams/${ex.id}/scoresheet`, adminCookie, {
        records: [{ studentId: students.budi, answers: [{ questionId: q3, score: 6 }] }],
      })
    ).json() as Sheet;
    expect(row(again, 'budi')).toMatchObject({ total: 10, percent: 100, essayPending: false });

    // Tidak hadir menolkan nilai tanpa menghapus jawaban; melepas tandanya mengembalikan nilai.
    const before = row(again, 'andi');
    const away = (
      await call('PUT', `/v1/exams/${ex.id}/scoresheet`, adminCookie, {
        records: [{ studentId: students.andi, absent: true }],
      })
    ).json() as Sheet;
    expect(row(away, 'andi')).toMatchObject({ absent: true, total: 0, percent: null });
    const back = (
      await call('PUT', `/v1/exams/${ex.id}/scoresheet`, adminCookie, {
        records: [{ studentId: students.andi, absent: false, answers: [] }],
      })
    ).json() as Sheet;
    expect(row(back, 'andi')).toMatchObject({ absent: false, total: before.total, answers: before.answers });
  });

  it('memvalidasi masukan dan izin', async () => {
    const ex = await makeExam();
    const [q1, , q3] = ex.q;
    const put = (b: object, cookie = adminCookie) => call('PUT', `/v1/exams/${ex.id}/scoresheet`, cookie, b);
    expect(
      (await put({ records: [{ studentId: students.andi, answers: [{ questionId: q1, answer: 'Z' }] }] }))
        .statusCode,
    ).toBe(400);
    expect(
      (await put({ records: [{ studentId: students.andi, answers: [{ questionId: q3, score: 7 }] }] }))
        .statusCode,
    ).toBe(400);
    expect((await put({ records: [{ studentId: students.pindah, answers: [] }] })).statusCode).toBe(400);
    expect(
      (
        await put({
          records: [
            { studentId: students.andi, answers: [{ questionId: crypto.randomUUID(), answer: 'A' }] },
          ],
        })
      ).statusCode,
    ).toBe(400);
    const body = { records: [{ studentId: students.andi, answers: [{ questionId: q1, answer: 'A' }] }] };
    expect((await put(body, bindTeacherCookie)).statusCode).toBe(403);
    expect((await put(body, principalCookie)).statusCode).toBe(403);
    expect((await put(body, mtkTeacherCookie)).statusCode).toBe(200);
  });
});

describe('kirim ke buku nilai', () => {
  it('membuat penilaian per kelas, mengisi skor 0-100, dan idempoten', async () => {
    const ex = await makeExam({ title: 'ASAS Matematika' });
    const [q1, q2, q3] = ex.q;
    await call('PUT', `/v1/exams/${ex.id}/scoresheet`, adminCookie, {
      records: [
        {
          studentId: students.andi,
          answers: [
            { questionId: q1, answer: 'B' },
            { questionId: q2, answer: 'C' },
            { questionId: q3, score: 3 },
          ],
        },
        {
          studentId: students.citra,
          answers: [
            { questionId: q1, answer: 'B' },
            { questionId: q2, answer: 'A' },
            { questionId: q3, score: 0 },
          ],
        },
        { studentId: students.budi, absent: true },
      ],
    });

    expect(
      (await call('POST', `/v1/exams/${ex.id}/grades`, principalCookie, { componentId })).statusCode,
    ).toBe(403);
    expect(
      (await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId: crypto.randomUUID() }))
        .statusCode,
    ).toBe(400);

    const sent = await call('POST', `/v1/exams/${ex.id}/grades`, mtkTeacherCookie, { componentId });
    expect(sent.statusCode, sent.body).toBe(200);
    expect(sent.json()).toEqual({ assessments: 2, scores: 3 });

    const db = app.platformDb;
    const assessments = await db.select().from(assessment).where(eq(assessment.examId, ex.id));
    expect(assessments).toHaveLength(2);
    expect(assessments[0]).toMatchObject({
      title: 'ASAS Matematika',
      componentId,
      maxScore: 100,
      date: '2026-12-08',
    });
    const scores = await db
      .select()
      .from(score)
      .where(eq(score.assessmentId, assessments.find((a) => a.classId === classA)!.id));
    const byStudent = new Map(scores.map((s) => [s.studentId, s.value]));
    expect(byStudent.get(students.andi as string)).toBe(70); // 4 + 3 dari 10
    expect(byStudent.get(students.budi as string)).toBeNull(); // tidak hadir

    // Ubah nilai lalu kirim ulang: penilaian yang sama diperbarui, tidak ganda.
    await call('PUT', `/v1/exams/${ex.id}/scoresheet`, adminCookie, {
      records: [{ studentId: students.andi, answers: [{ questionId: q3, score: 6 }] }],
    });
    await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId });
    expect(await db.select().from(assessment).where(eq(assessment.examId, ex.id))).toHaveLength(2);
    const after = await db
      .select()
      .from(score)
      .where(eq(score.studentId, students.andi as string));
    expect(after.map((s) => s.value)).toEqual([100]);
  });

  it('esai belum dinilai menahan pengiriman kecuali dikonfirmasi', async () => {
    const ex = await makeExam({ title: 'Esai tertunda' });
    const [q1] = ex.q;
    await call('PUT', `/v1/exams/${ex.id}/scoresheet`, adminCookie, {
      records: [{ studentId: students.andi, answers: [{ questionId: q1, answer: 'B' }] }], // esai tak diisi
    });
    const held = await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId });
    expect(held.statusCode).toBe(409);
    expect(held.json().error.code).toBe('essay_pending');
    const sent = await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, {
      componentId,
      allowPending: true,
    });
    expect(sent.statusCode, sent.body).toBe(200);
    expect(sent.json().scores).toBe(1);
  });

  it('rapor final mengunci pengiriman ulang dan lembar jawaban yang sudah terkirim', async () => {
    const ex = await makeExam({ title: 'Terkunci rapor' });
    const [q1, q2, q3] = ex.q;
    const sheet = (value: number) =>
      call('PUT', `/v1/exams/${ex.id}/scoresheet`, adminCookie, {
        records: [
          {
            studentId: students.andi,
            answers: [
              { questionId: q1, answer: 'B' },
              { questionId: q2, answer: 'C' },
              { questionId: q3, score: value },
            ],
          },
        ],
      });
    expect((await sheet(3)).statusCode).toBe(200);
    expect((await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId })).statusCode).toBe(
      200,
    );

    const [final] = await app.platformDb
      .insert(reportCard)
      .values({
        schoolId,
        semesterId,
        studentId: students.andi as string,
        classId: classA,
        status: 'final',
        snapshot: {},
        finalizedAt: new Date(),
        finalizedBy: 'uji',
      })
      .returning();
    try {
      const push = await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId });
      expect(push.statusCode).toBe(409);
      expect(push.json().error.code).toBe('report_final');
      const edit = await sheet(6);
      expect(edit.statusCode).toBe(409);
      expect(edit.json().error.code).toBe('report_final');
    } finally {
      await app.platformDb.delete(reportCard).where(eq(reportCard.id, final!.id));
    }
    // Setelah rapor dibuka (baris dihapus), pengiriman dan perubahan berjalan lagi.
    expect((await sheet(6)).statusCode).toBe(200);
    expect((await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId })).statusCode).toBe(
      200,
    );
  });

  it('semester beku: komponen yang dibuat sesudah pembekuan ditolak 409 component_not_in_semester', async () => {
    const ex = await makeExam({ title: 'Komponen baru' });
    const [q1, q2, q3] = ex.q;
    await call('PUT', `/v1/exams/${ex.id}/scoresheet`, adminCookie, {
      records: [
        {
          studentId: students.andi,
          answers: [
            { questionId: q1, answer: 'B' },
            { questionId: q2, answer: 'C' },
            { questionId: q3, score: 3 },
          ],
        },
      ],
    });
    const db = app.platformDb;
    await freezeSemesterGradingConfig(db, {
      schoolId,
      semesterId,
      origin: 'manual',
      actorId: null,
      overwrite: true,
    });
    try {
      const [late] = await db
        .insert(gradeComponent)
        .values({ schoolId, name: `Susulan ${Date.now()}`, weight: 10 })
        .returning();
      const rejected = await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, {
        componentId: late!.id,
      });
      expect(rejected.statusCode).toBe(409);
      expect(rejected.json().error.code).toBe('component_not_in_semester');
      // Komponen yang ada di salinan beku tetap diterima.
      expect((await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId })).statusCode).toBe(
        200,
      );
    } finally {
      await db.delete(semesterGradingConfig).where(eq(semesterGradingConfig.semesterId, semesterId));
    }
  });

  it('ujian tanpa soal ditolak', async () => {
    const ex = (
      await call('POST', '/v1/exams', adminCookie, {
        title: 'Kosong',
        semesterId,
        subjectId: mtkId,
        classIds: [classA],
      })
    ).json();
    const res = await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('no_questions');
  });
});

describe('kategori asesmen (fase 3, T6)', () => {
  const sheetFor = (id: string, q: [string, string, string], essay: number) =>
    call('PUT', `/v1/exams/${id}/scoresheet`, adminCookie, {
      records: [
        {
          studentId: students.andi,
          answers: [
            { questionId: q[0], answer: 'B' },
            { questionId: q[1], answer: 'C' },
            { questionId: q[2], score: essay },
          ],
        },
      ],
    });
  const mtkFinalOfAndi = async () => {
    const res = await call(
      'GET',
      `/v1/grading/recap?semesterId=${semesterId}&classId=${classA}&subjectId=${mtkId}`,
      adminCookie,
    );
    return (res.json().students as { studentId: string; final: number | null }[]).find(
      (s) => s.studentId === students.andi,
    )!.final;
  };

  it('dorong ke komponen formatif: penilaian formatif yang tidak masuk nilai akhir; teknik bawaan test', async () => {
    const db = app.platformDb;
    const [kuis] = await db
      .insert(gradeComponent)
      .values({ schoolId, name: `Kuis ${run}`, weight: 0, category: 'formative', includeInFinal: false })
      .returning();
    const ex = await makeExam({ title: 'Kuis formatif' });
    expect((await sheetFor(ex.id, ex.q, 3)).statusCode).toBe(200);
    const before = await mtkFinalOfAndi();

    const sent = await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId: kuis!.id });
    expect(sent.statusCode, sent.body).toBe(200);
    const rows = await db.select().from(assessment).where(eq(assessment.examId, ex.id));
    expect(rows).toHaveLength(2);
    expect(
      rows.every((r) => r.componentId === kuis!.id && r.technique === 'test' && r.purpose === null),
    ).toBe(true);
    // Kategori diturunkan dari komponen; nilai akhir tidak berubah, rata-rata formatif tampil terpisah.
    const list = (
      await call('GET', `/v1/assessments?semesterId=${semesterId}&classId=${classA}`, adminCookie)
    ).json();
    expect(list.find((a: { title: string }) => a.title === 'Kuis formatif')).toMatchObject({
      category: 'formative',
      includeInFinal: false,
      technique: 'test',
    });
    expect(await mtkFinalOfAndi()).toBe(before);
    const recap = (
      await call(
        'GET',
        `/v1/grading/recap?semesterId=${semesterId}&classId=${classA}&subjectId=${mtkId}`,
        adminCookie,
      )
    ).json();
    expect(
      recap.students.find((s: { studentId: string }) => s.studentId === students.andi).formative,
    ).toMatchObject({ average: 70, count: 1 });
  });

  it('dorong ulang tidak mengubah technique dan purpose yang diatur guru; skor asli berubah; technique awal dari body', async () => {
    const db = app.platformDb;
    const [kuis] = await db
      .insert(gradeComponent)
      .values({
        schoolId,
        name: `Asesmen awal ${run}`,
        weight: 0,
        category: 'formative',
        includeInFinal: false,
      })
      .returning();
    const ex = await makeExam({ title: 'Asesmen awal CBT' });
    expect((await sheetFor(ex.id, ex.q, 3)).statusCode).toBe(200);
    expect(
      (
        await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, {
          componentId: kuis!.id,
          technique: 'project',
        })
      ).statusCode,
    ).toBe(200);
    const created = await db.select().from(assessment).where(eq(assessment.examId, ex.id));
    expect(created.every((a) => a.technique === 'project')).toBe(true);

    // Guru mengubah tanda penilaian kelas A.
    const target = created.find((a) => a.classId === classA)!;
    const edit = await call('PUT', `/v1/assessments/${target.id}`, adminCookie, {
      componentId: kuis!.id,
      title: target.title,
      date: target.date,
      maxScore: 100,
      purpose: 'initial',
      technique: 'observation',
    });
    expect(edit.statusCode, edit.body).toBe(200);

    // Skor asli berubah, dorong ulang (tanpa technique): tanda tidak tertimpa.
    expect((await sheetFor(ex.id, ex.q, 6)).statusCode).toBe(200);
    expect(
      (
        await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, {
          componentId: kuis!.id,
          technique: 'test',
        })
      ).statusCode,
    ).toBe(200);
    const [after] = await db.select().from(assessment).where(eq(assessment.id, target.id));
    expect(after).toMatchObject({ purpose: 'initial', technique: 'observation' });
    const [sc] = await db.select().from(score).where(eq(score.assessmentId, target.id));
    expect(sc!.value).toBe(100);
    expect(await db.select().from(assessment).where(eq(assessment.examId, ex.id))).toHaveLength(2);

    // Mengganti komponen ke sumatif saat penilaian bertanda initial ditolak (tanda tidak dihapus diam-diam).
    const clash = await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId });
    expect(clash.statusCode).toBe(400);
    expect(clash.json().error.code).toBe('initial_requires_formative');
    const [still] = await db.select().from(assessment).where(eq(assessment.id, target.id));
    expect(still).toMatchObject({ purpose: 'initial', componentId: kuis!.id });
  });
  it('dorong ulang mempertahankan kaitan TP yang diatur guru (T6 tahap 3.3)', async () => {
    const db = app.platformDb;
    const [cp] = await db
      .insert(learningOutcome)
      .values({ schoolId, subjectId: mtkId, phase: 'D', description: 'CP kaitan' })
      .returning();
    const [tp] = await db
      .insert(learningObjective)
      .values({ schoolId, outcomeId: cp!.id, description: 'TP kaitan' })
      .returning();
    const ex = await makeExam({ title: 'Ujian dengan TP' });
    expect((await sheetFor(ex.id, ex.q, 3)).statusCode).toBe(200);
    expect((await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId })).statusCode).toBe(
      200,
    );
    const created = await db.select().from(assessment).where(eq(assessment.examId, ex.id));
    const target = created.find((a) => a.classId === classA)!;
    // Penilaian hasil ujian CBT boleh dikaitkan ke TP.
    const link = await call('PUT', `/v1/assessments/${target.id}/objectives`, adminCookie, {
      objectiveIds: [tp!.id],
    });
    expect(link.statusCode, link.body).toBe(200);
    expect(link.json().objectives.map((o: { id: string }) => o.id)).toEqual([tp!.id]);

    // Skor asli berubah lalu dorong ulang: nilai tertimpa, kaitan TP tetap.
    expect((await sheetFor(ex.id, ex.q, 6)).statusCode).toBe(200);
    expect((await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId })).statusCode).toBe(
      200,
    );
    const links = await db
      .select()
      .from(assessmentObjective)
      .where(eq(assessmentObjective.assessmentId, target.id));
    expect(links.map((l) => l.objectiveId)).toEqual([tp!.id]);
    const [sc] = await db.select().from(score).where(eq(score.assessmentId, target.id));
    expect(sc!.value).toBe(100);
    const [still] = await db.select().from(assessment).where(eq(assessment.id, target.id));
    expect(still!.id).toBe(target.id);
  });
  it('dorong ulang mengubah skor asli tetapi percobaan remedial tetap (T6 tahap 3.5, R13)', async () => {
    const db = app.platformDb;
    const ex = await makeExam({ title: 'Ujian dengan remedial' });
    expect((await sheetFor(ex.id, ex.q, 3)).statusCode).toBe(200);
    expect((await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId })).statusCode).toBe(
      200,
    );
    const target = (await db.select().from(assessment).where(eq(assessment.examId, ex.id))).find(
      (a) => a.classId === classA,
    )!;
    const before = await db.select().from(score).where(eq(score.assessmentId, target.id));
    const first = before.find((b) => b.value !== null)!;
    await db.insert(scoreRemedialAttempt).values({
      schoolId,
      assessmentId: target.id,
      studentId: first.studentId,
      attemptNo: 1,
      value: 88,
      takenOn: '2026-12-10',
      recordedBy: 'uji',
    });

    // Skor asli berubah lalu dorong ulang: skor asli tertimpa, percobaan remedial tetap utuh.
    expect((await sheetFor(ex.id, ex.q, 6)).statusCode).toBe(200);
    expect((await call('POST', `/v1/exams/${ex.id}/grades`, adminCookie, { componentId })).statusCode).toBe(
      200,
    );
    const [after] = await db
      .select()
      .from(score)
      .where(sql`${score.assessmentId} = ${target.id} and ${score.studentId} = ${first.studentId}`);
    expect(after!.value).not.toBe(first.value);
    const attempts = await db
      .select()
      .from(scoreRemedialAttempt)
      .where(eq(scoreRemedialAttempt.assessmentId, target.id));
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({ attemptNo: 1, value: 88, studentId: first.studentId });
    // Audit dorong ulang memuat jumlah skor yang berubah dan percobaan yang dipertahankan (R13).
    const pushes = await db
      .select()
      .from(auditLog)
      .where(sql`${auditLog.action} = 'exam.grades_push' and ${auditLog.entityId} = ${ex.id}`);
    const last = pushes.map((p) => p.details as Record<string, number>).find((d) => d.scoresChanged);
    expect(last?.scoresChanged).toBeGreaterThan(0);
    expect(last?.remedialAttemptsKept).toBe(1);
  });
});
