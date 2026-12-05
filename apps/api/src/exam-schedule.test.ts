import {
  academicYear,
  assignRoles,
  calendarEvent,
  classRoom,
  dailyAttendance,
  enrollment,
  entitlement,
  eq,
  exam,
  foundation,
  lessonPeriod,
  member,
  scheduleEntry,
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
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { loadEnv } from './env';

try {
  process.loadEnvFile(new URL('../../../.env', import.meta.url));
} catch {
  // CI mengisi variabel langsung.
}

/** Masa ujian: jadwal pelajaran (replace/overlap, cakupan) dan jam absensi gerbang. */
const run = Math.random().toString(36).slice(2, 8);
const password = 'kata-sandi-uji-12345';
const origin = 'http://localhost:3000';
// Senin di masa lalu di dalam tahun ajaran uji.
const MONDAY = '2026-10-12';

let app: Awaited<ReturnType<typeof buildApp>>;
let schoolId = '';
let foundationId = '';
let yearId = '';
let adminCookie = '';
const userIds: string[] = [];
const ids = {} as Record<string, string>;
const db = () => app.platformDb;

async function makeUser(label: string) {
  const email = `${label}-${run}@example.test`;
  const res = await app.auth.api.signUpEmail({ body: { name: label, email, password } });
  userIds.push(res.user.id);
  return { id: res.user.id, email };
}
async function login(email: string) {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/sign-in/email',
    headers: { origin, 'content-type': 'application/json' },
    payload: { email, password },
  });
  return res.cookies.map((c) => `${c.name}=${c.value}`).join('; ');
}
const call = (method: 'GET' | 'POST' | 'PUT', url: string, payload?: object) =>
  app.inject({
    method,
    url,
    headers: {
      cookie: adminCookie,
      'x-school-id': schoolId,
      origin,
      ...(payload ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload ? { payload } : {}),
  });
const code = (res: { json: () => { error?: { code?: string } } }) => res.json().error?.code;

/** Masa ujian langsung ke DB (melewati validasi API). */
const period = (extra: Partial<typeof calendarEvent.$inferInsert>) =>
  db()
    .insert(calendarEvent)
    .values({
      schoolId,
      academicYearId: yearId,
      type: 'exam',
      title: 'PTS',
      startsOn: '2026-10-05',
      endsOn: '2026-10-16',
      ...extra,
    });

/** Sel jadwal hari itu: "kelas-jam". */
async function cells() {
  const res = await call('GET', `/v1/lessons?date=${MONDAY}`);
  expect(res.statusCode).toBe(200);
  const body = res.json() as {
    examDay: { periods: { scheduleMode: string | null }[]; exams: unknown[] } | null;
    lessons: { className: string; periodNumber: number }[];
  };
  return { body, keys: body.lessons.map((l) => `${l.className}-${l.periodNumber}`).sort() };
}
const all = (cls: string) => [1, 2, 3].map((n) => `${cls}-${n}`);

beforeAll(async () => {
  app = await buildApp(
    loadEnv({ ...process.env, NODE_ENV: 'test', PAYMENT_PROVIDER: 'dev', MIDTRANS_SERVER_KEY: '' }),
  );
  await app.ready();
  const [f] = await db()
    .insert(foundation)
    .values({ name: 'Yayasan Masa Ujian', slug: `ymu-${run}` })
    .returning();
  foundationId = f!.id;
  const [sub] = await db()
    .insert(subscription)
    .values({
      foundationId,
      period: 'monthly',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000),
    })
    .returning();
  const [s] = await db()
    .insert(school)
    .values({ foundationId, slug: `mu-${run}`, name: 'Sekolah MU' })
    .returning();
  schoolId = s!.id;
  await seedSchoolRoles(db(), schoolId);
  for (const moduleKey of ['schedule', 'attendance']) {
    await db()
      .insert(entitlement)
      .values({ schoolId, moduleKey, subscriptionId: sub!.id, validUntil: sub!.currentPeriodEnd });
  }
  const [y] = await db()
    .insert(academicYear)
    .values({ schoolId, name: '2026/2027', startsOn: '2026-07-13', endsOn: '2027-06-30', isActive: true })
    .returning();
  yearId = y!.id;
  const [sem] = await db()
    .insert(semester)
    .values({
      schoolId,
      academicYearId: yearId,
      name: 'Ganjil',
      startsOn: '2026-07-13',
      endsOn: '2026-12-31',
    })
    .returning();
  const u = await makeUser('admin-masa-ujian');
  const [m] = await db().insert(member).values({ userId: u.id, schoolId }).returning();
  await assignRoles(db(), m!.id, schoolId, ['school_admin']);
  adminCookie = await login(u.email);

  const periods = [
    ['07:00', '07:40'],
    ['07:40', '08:20'],
    ['08:20', '09:00'],
  ] as const;
  const periodIds: string[] = [];
  for (const [i, [startsAt, endsAt]] of periods.entries()) {
    const [p] = await db()
      .insert(lessonPeriod)
      .values({ schoolId, number: i + 1, startsAt, endsAt })
      .returning();
    periodIds.push(p!.id);
  }
  const [sub1] = await db()
    .insert(subject)
    .values({ schoolId, code: `mat-${run}`, name: 'Matematika' })
    .returning();
  // Kelas 10-A, 10-B (tingkat 10), 11-C (tingkat 11), masing-masing satu murid dan jam 1-3 hari Senin.
  for (const [key, name, level] of [
    ['a', '10-A', '10'],
    ['b', '10-B', '10'],
    ['c', '11-C', '11'],
  ] as const) {
    const [t] = await db()
      .insert(teacher)
      .values({ schoolId, name: `Guru ${key}` })
      .returning();
    const [c] = await db()
      .insert(classRoom)
      .values({ schoolId, academicYearId: yearId, name, level })
      .returning();
    ids[key] = c!.id;
    const [st] = await db()
      .insert(student)
      .values({ schoolId, name: `Siswa ${key}`, gender: 'L', status: 'active', nis: `${key}-${run}` })
      .returning();
    ids[`s${key}`] = st!.id;
    await db()
      .insert(enrollment)
      .values({ schoolId, studentId: st!.id, classId: c!.id, academicYearId: yearId });
    for (const [i, periodId] of periodIds.entries()) {
      const [e] = await db()
        .insert(scheduleEntry)
        .values({
          schoolId,
          academicYearId: yearId,
          classId: c!.id,
          subjectId: sub1!.id,
          teacherId: t!.id,
          weekday: 1,
          periodId,
        })
        .returning();
      ids[`e${key}${i + 1}`] = e!.id;
    }
  }
  // Ujian kelas 10-A hari Senin 07:50-08:10: hanya beririsan dengan jam 2.
  await db()
    .insert(exam)
    .values({
      schoolId,
      typeName: 'PTS',
      typeShort: 'PTS',
      title: 'PTS Matematika',
      semesterId: sem!.id,
      subjectId: sub1!.id,
      classIds: [ids.a!],
      examDate: MONDAY,
      startTime: '07:50',
      durationMinutes: 20,
      status: 'ready',
      createdBy: 'test',
    });
});

afterEach(async () => {
  await db().delete(calendarEvent).where(eq(calendarEvent.schoolId, schoolId));
});

afterAll(async () => {
  for (const table of [
    'audit_log',
    'outbox',
    'tap_event',
    'daily_attendance',
    'lesson_attendance',
    'exam',
    'schedule_entry',
    'lesson_period',
    'enrollment',
    'student',
    'teacher',
    'subject',
    'calendar_event',
    'class_room',
    'semester',
    'academic_year',
    'member',
    'role',
    'entitlement',
  ]) {
    await db().execute(sql`delete from ${sql.identifier(table)} where school_id = ${schoolId}`);
  }
  await db().delete(school).where(eq(school.id, schoolId));
  await db().execute(sql`delete from subscription where foundation_id = ${foundationId}`);
  await db().delete(foundation).where(eq(foundation.id, foundationId));
  for (const uid of userIds) await db().delete(user).where(eq(user.id, uid));
  await app.close();
});

describe('masa ujian: jadwal pelajaran', () => {
  it('tanpa masa ujian atau tanpa scheduleMode jadwal tidak berubah', async () => {
    const none = await cells();
    expect(none.keys).toEqual([...all('10-A'), ...all('10-B'), ...all('11-C')]);
    expect(none.body.examDay).toBeNull();
    await period({ scope: 'school' });
    const marker = await cells();
    expect(marker.keys).toEqual(none.keys);
    expect(marker.body.examDay?.periods).toHaveLength(1);
    expect(marker.body.examDay?.exams).toEqual([]);
  });

  it('replace menyembunyikan semua jam kelas tercakup; kelas lain tetap', async () => {
    await period({ scope: 'level', level: '10', scheduleMode: 'replace' });
    const r = await cells();
    expect(r.keys).toEqual(all('11-C'));
    expect(r.body.examDay?.periods[0]?.scheduleMode).toBe('replace');
    expect(r.body.examDay?.exams).toHaveLength(1);
  });

  it('overlap hanya menyembunyikan jam yang beririsan dengan ujian kelas itu', async () => {
    await period({ scope: 'school', scheduleMode: 'overlap' });
    const r = await cells();
    expect(r.keys).toEqual(['10-A-1', '10-A-3', ...all('10-B'), ...all('11-C')]);
  });

  it('cakupan di luar kelas tidak berubah', async () => {
    await period({ scope: 'level', level: '11', scheduleMode: 'replace' });
    const r = await cells();
    expect(r.keys).toEqual([...all('10-A'), ...all('10-B')]);
  });

  it('absensi jam yang digantikan ditolak 409 replaced_by_exam; jam lain tetap bisa', async () => {
    await period({ scope: 'level', level: '10', scheduleMode: 'replace' });
    const put = (entryId: string, studentId: string) =>
      call('PUT', '/v1/lesson-attendance', {
        scheduleEntryId: entryId,
        date: MONDAY,
        records: [{ studentId, status: 'present' }],
      });
    const replaced = await put(ids.ea1!, ids.sa!);
    expect(replaced.statusCode).toBe(409);
    expect(code(replaced)).toBe('replaced_by_exam');
    expect((await put(ids.ec1!, ids.sc!)).statusCode).toBe(200);
  });

  it('rekap jam belum terisi tidak menghitung jam yang digantikan', async () => {
    const names = async () => {
      const res = await call('GET', `/v1/attendance/report/lessons-unfilled?date=${MONDAY}`);
      expect(res.statusCode).toBe(200);
      return new Set((res.json().lessons as { className: string }[]).map((l) => l.className));
    };
    expect((await names()).has('10-A')).toBe(true);
    await period({ scope: 'level', level: '10', scheduleMode: 'replace' });
    const after = await names();
    expect(after.has('10-A')).toBe(false);
    expect(after.has('11-C')).toBe(true);
  });
});

describe('masa ujian: kalender dan gerbang', () => {
  it('validasi field masa ujian di API kalender', async () => {
    const url = `/v1/academic-years/${yearId}/events`;
    const base = { title: 'PTS', startsOn: '2026-10-05', endsOn: '2026-10-16' };
    const bad = await call('POST', url, { ...base, type: 'activity', scheduleMode: 'replace' });
    expect(bad.statusCode).toBe(400);
    expect((await call('POST', url, { ...base, type: 'exam', scope: 'level', level: '99' })).statusCode).toBe(
      400,
    );
    expect((await call('POST', url, { ...base, type: 'exam', scope: 'level' })).statusCode).toBe(400);
    expect((await call('POST', url, { ...base, type: 'exam', lateAfter: '8:00' })).statusCode).toBe(400);
    const good = await call('POST', url, {
      ...base,
      type: 'exam',
      scope: 'level',
      level: '10',
      scheduleMode: 'overlap',
      lateAfter: '08:00',
      departureFrom: '10:00',
    });
    expect(good.statusCode).toBe(201);
    expect(good.json()).toMatchObject({
      level: '10',
      scheduleMode: 'overlap',
      lateAfter: '08:00',
      departureFrom: '10:00',
    });
  });

  it('gerbang memakai jam terlambat masa ujian hanya untuk kelas tercakup', async () => {
    await period({ scope: 'level', level: '10', lateAfter: '08:00' });
    const tap = (studentId: string) =>
      call('POST', '/v1/gate/manual', {
        date: MONDAY,
        direction: 'in',
        at: '07:30',
        entries: [{ studentId }],
      });
    expect((await tap(ids.sa!)).statusCode).toBe(200);
    expect((await tap(ids.sc!)).statusCode).toBe(200);
    const rows = await db().select().from(dailyAttendance).where(eq(dailyAttendance.date, MONDAY));
    const status = (id: string) => rows.find((r) => r.studentId === id)?.status;
    // Kebijakan bawaan terlambat setelah 07:15: kelas 11 terlambat, kelas 10 (masa ujian, 08:00) tepat waktu.
    expect(status(ids.sa!)).toBe('present');
    expect(status(ids.sc!)).toBe('late');
  });
});
