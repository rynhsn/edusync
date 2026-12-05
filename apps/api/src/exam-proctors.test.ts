import {
  academicYear,
  assignRoles,
  calendarEvent,
  classRoom,
  enrollment,
  entitlement,
  eq,
  examAttempt,
  examRoomAssignment,
  examType,
  foundation,
  member,
  school,
  seedSchoolRoles,
  semester,
  sql,
  student,
  subject,
  subscription,
  teacher,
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
const D1 = '2026-12-07';
const D2 = '2026-12-08';

let app: Awaited<ReturnType<typeof buildApp>>;
let foundationId = '';
let schoolId = '';
let eventId = '';
let examId = '';
let classA = '';
let classB = '';
let adminCookie = '';
let guruCookie = '';
let guru2Cookie = '';
let guruId = '';
let guru2Id = '';
let guruPlainId = '';
const room: Record<string, string> = {};
const ids: Record<string, string> = {};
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

const assign = (over: Record<string, unknown>, cookie = adminCookie) =>
  call('POST', '/v1/exam/proctors', cookie, {
    eventId,
    roomId: room.R1,
    date: D1,
    startsAt: '07:30',
    endsAt: '09:00',
    teacherId: guruId,
    ...over,
  });

type Sessions = {
  days: {
    date: string;
    sessions: {
      startsAt: string;
      places: { kind: string; name: string; studentCount: number; proctors: { teacherName: string }[] }[];
    }[];
  }[];
};

beforeAll(async () => {
  app = await buildApp(
    loadEnv({ ...process.env, NODE_ENV: 'test', PAYMENT_PROVIDER: 'dev', MIDTRANS_SERVER_KEY: '' }),
  );
  await app.ready();
  const db = app.platformDb;
  const [f] = await db
    .insert(foundation)
    .values({ name: 'Yayasan Pengawas', slug: `ypw-${run}` })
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
    .values({ foundationId, slug: `pengawas-${run}`, name: 'Sekolah Pengawas' })
    .returning();
  schoolId = s!.id;
  await seedSchoolRoles(db, schoolId);
  await db
    .insert(entitlement)
    .values({ schoolId, moduleKey: 'exams', subscriptionId: sub!.id, validUntil: sub!.currentPeriodEnd });
  const [y] = await db
    .insert(academicYear)
    .values({ schoolId, name: '2026/2027', startsOn: '2026-07-13', endsOn: '2027-06-30', isActive: true })
    .returning();
  const [sem] = await db
    .insert(semester)
    .values({ schoolId, academicYearId: y!.id, name: 'Ganjil', startsOn: '2026-07-13', endsOn: '2026-12-19' })
    .returning();
  const [type] = await db
    .insert(examType)
    .values({ schoolId, name: 'Asesmen Akhir', shortName: 'ASAS' })
    .returning();
  const [ka, kb] = await db
    .insert(classRoom)
    .values([
      { schoolId, academicYearId: y!.id, name: '7A', level: '7' },
      { schoolId, academicYearId: y!.id, name: '7B', level: '7' },
    ])
    .returning();
  classA = ka!.id;
  classB = kb!.id;
  for (const [name, classId] of [
    ['Ani', classA],
    ['Budi', classA],
    ['Citra', classA],
    ['Dodi', classB],
  ] as const) {
    const [st] = await db.insert(student).values({ schoolId, name, gender: 'L' }).returning();
    ids[name] = st!.id;
    await db.insert(enrollment).values({ schoolId, studentId: st!.id, classId, academicYearId: y!.id });
  }
  const [ev] = await db
    .insert(calendarEvent)
    .values({
      schoolId,
      academicYearId: y!.id,
      type: 'exam',
      scope: 'school',
      title: 'ASAS Ganjil',
      startsOn: D1,
      endsOn: D2,
      examTypeId: type!.id,
    })
    .returning();
  eventId = ev!.id;
  const [mtk] = await db.insert(subject).values({ schoolId, code: 'MTK', name: 'Matematika' }).returning();

  adminCookie = (await join('admin-pengawas', ['school_admin'])).cookie;
  const g1 = await join('guru-pengawas', ['teacher']);
  const g2 = await join('guru2-pengawas', ['teacher']);
  guruCookie = g1.cookie;
  guru2Cookie = g2.cookie;
  const ts = await db
    .insert(teacher)
    .values([
      { schoolId, name: 'Bu Guru', memberId: g1.memberId },
      { schoolId, name: 'Pak Dua', memberId: g2.memberId },
      { schoolId, name: 'Tanpa Akun' },
    ])
    .returning();
  [guruId, guru2Id, guruPlainId] = ts.map((t) => t.id) as [string, string, string];

  for (const name of ['R1', 'R2']) {
    room[name] = (await call('POST', '/v1/exam/rooms', adminCookie, { name })).json().id;
  }
  await db.insert(examRoomAssignment).values(
    (
      [
        ['Ani', 'R1'],
        ['Budi', 'R1'],
        ['Citra', 'R2'],
      ] as const
    ).map(([n, r]) => ({
      schoolId,
      semesterId: sem!.id,
      examTypeId: type!.id,
      studentId: ids[n]!,
      roomId: room[r]!,
    })),
  );
  const created = await call('POST', '/v1/exams', adminCookie, {
    title: 'ASAS Matematika',
    examTypeId: type!.id,
    semesterId: sem!.id,
    subjectId: mtk!.id,
    classIds: [classA, classB],
    mode: 'paper',
    status: 'ready',
    examDate: D1,
    startTime: '07:30',
    durationMinutes: 90,
  });
  expect(created.statusCode, created.body).toBe(201);
  examId = created.json().id;
});

afterAll(async () => {
  const db = app.platformDb;
  for (const table of [
    'audit_log',
    'exam_proctor',
    'exam_attempt',
    'exam_room_assignment',
    'exam_room',
    'exam',
    'subject',
    'calendar_event',
    'enrollment',
    'student',
    'exam_type',
    'teacher',
    'semester',
    'class_room',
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

describe('pengawas ujian', () => {
  it('sesi: ruang berpeserta, kelas bagi yang belum berruang; hanya hari beujian', async () => {
    const res = await call('GET', `/v1/exam/periods/${eventId}/sessions`, adminCookie);
    expect(res.statusCode, res.body).toBe(200);
    const body = res.json() as Sessions;
    expect(body.days.map((d) => d.date)).toEqual([D1]);
    const [sess] = body.days[0]!.sessions;
    expect(sess!.startsAt).toBe('07:30');
    expect(sess!.places.map((p) => [p.kind, p.name, p.studentCount])).toEqual([
      ['class', '7B', 1],
      ['room', 'R1', 2],
      ['room', 'R2', 1],
    ]);
    expect((await call('GET', `/v1/exam/periods/${eventId}/sessions`, guruCookie)).statusCode).toBe(403);
    const periods = (await call('GET', '/v1/exam/periods', adminCookie)).json();
    expect(periods.map((p: { id: string }) => p.id)).toEqual([eventId]);
    expect((await call('GET', `/v1/exam/periods/${guruId}/sessions`, adminCookie)).statusCode).toBe(404);
  });

  it('tugaskan, bentrok, validasi, hapus; guru biasa ditolak', async () => {
    expect((await assign({}, guruCookie)).statusCode).toBe(403);
    const ok = await assign({});
    expect(ok.statusCode, ok.body).toBe(201);
    expect(ok.json().placeName).toBe('R1');

    const clash = await assign({ roomId: room.R2, startsAt: '08:00', endsAt: '10:00' });
    expect(clash.statusCode).toBe(409);
    expect(clash.json().error.code).toBe('proctor_clash');
    expect(clash.json().error.message).toContain('R1');

    expect((await assign({ roomId: room.R2, startsAt: '09:00', endsAt: '10:00' })).statusCode).toBe(201);
    expect((await assign({ date: '2026-12-20', teacherId: guru2Id })).statusCode).toBe(400);
    expect((await assign({ classId: classB, teacherId: guru2Id })).statusCode).toBe(400);
    expect((await assign({ startsAt: '10:00', endsAt: '09:00', teacherId: guru2Id })).statusCode).toBe(400);
    expect((await assign({ teacherId: crypto.randomUUID() })).statusCode).toBe(400);

    const sess = (await call('GET', `/v1/exam/periods/${eventId}/sessions`, adminCookie)).json() as Sessions;
    const r1 = sess.days[0]!.sessions[0]!.places.find((p) => p.name === 'R1');
    expect(r1!.proctors.map((p) => p.teacherName)).toEqual(['Bu Guru']);

    const del = await call('DELETE', `/v1/exam/proctors/${ok.json().id}`, adminCookie);
    expect(del.statusCode).toBe(200);
    expect((await call('DELETE', `/v1/exam/proctors/${ok.json().id}`, adminCookie)).statusCode).toBe(404);
  });

  it('bulk semua-atau-tidak, bentrok antar-isi', async () => {
    const item = (over: Record<string, unknown>) => ({
      eventId,
      roomId: room.R2,
      date: D2,
      startsAt: '07:30',
      endsAt: '09:00',
      teacherId: guruPlainId,
      ...over,
    });
    const bad = await call('POST', '/v1/exam/proctors/bulk', adminCookie, {
      items: [item({}), item({ roomId: room.R1 })],
    });
    expect(bad.statusCode).toBe(409);
    const ok = await call('POST', '/v1/exam/proctors/bulk', adminCookie, {
      items: [item({}), item({ roomId: room.R1, teacherId: guru2Id })],
    });
    expect(ok.statusCode, ok.body).toBe(201);
    expect(ok.json()).toHaveLength(2);
  });

  it('jadwal saya hanya milik guru yang login', async () => {
    const mine = (await call('GET', `/v1/exam/proctors/mine?date=${D1}`, guruCookie)).json();
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ placeName: 'R2', startsAt: '09:00', studentCount: 0 });
    const g2 = (await call('GET', `/v1/exam/proctors/mine?from=${D1}&to=${D2}`, guru2Cookie)).json();
    expect(g2.map((x: { placeName: string }) => x.placeName)).toEqual(['R1']);
    expect(g2[0]).toMatchObject({ date: D2, studentCount: 0 });
  });

  it('roster: pengawas sendiri saja; tandai absen; CBT yang sudah mulai tidak bisa diabsenkan', async () => {
    const mk = await assign({
      roomId: room.R1,
      date: D1,
      startsAt: '07:30',
      endsAt: '09:00',
      teacherId: guru2Id,
    });
    expect(mk.statusCode, mk.body).toBe(201);
    const id = mk.json().id as string;

    expect((await call('GET', `/v1/exam/proctors/${id}/roster`, guruCookie)).statusCode).toBe(403);
    const r = await call('GET', `/v1/exam/proctors/${id}/roster`, guru2Cookie);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json().rows.map((x: { name: string }) => x.name)).toEqual(['Ani', 'Budi']);

    const put = (records: object[], cookie = guru2Cookie) =>
      call('PUT', `/v1/exam/proctors/${id}/roster`, cookie, { records });
    expect((await put([{ examId, studentId: ids.Ani, absent: true }], guruCookie)).statusCode).toBe(403);
    expect((await put([{ examId, studentId: ids.Citra, absent: true }])).statusCode).toBe(400);
    expect((await put([{ examId, studentId: ids.Ani, absent: true }])).statusCode).toBe(200);
    let rows = (await call('GET', `/v1/exam/proctors/${id}/roster`, adminCookie)).json().rows;
    expect(rows.find((x: { name: string }) => x.name === 'Ani').absent).toBe(true);

    await app.platformDb
      .insert(examAttempt)
      .values({ schoolId, examId, studentId: ids.Budi!, startedAt: new Date(), updatedBy: 'uji' });
    const started = await put([
      { examId, studentId: ids.Ani, absent: false },
      { examId, studentId: ids.Budi, absent: true },
    ]);
    expect(started.statusCode).toBe(409);
    expect(started.json().error.code).toBe('attempt_started');
    rows = (await call('GET', `/v1/exam/proctors/${id}/roster`, guru2Cookie)).json().rows;
    expect(rows.find((x: { name: string }) => x.name === 'Ani').absent).toBe(true); // tidak ada yang berubah
    expect(rows.find((x: { name: string }) => x.name === 'Budi')).toMatchObject({
      started: true,
      absent: false,
    });

    expect((await put([{ examId, studentId: ids.Ani, absent: false }])).statusCode).toBe(200);
  });
});
