import {
  academicYear,
  assignRoles,
  classRoom,
  enrollment,
  entitlement,
  eq,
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

// Pengampu bersama (team teaching): satu mapel diampu beberapa guru, nilai akhir tetap satu.
const run = Math.random().toString(36).slice(2, 8);
const password = 'kata-sandi-uji-12345';
const origin = 'http://localhost:3000';

let app: Awaited<ReturnType<typeof buildApp>>;
let schoolId = '';
let otherId = '';
let foundationId = '';
const userIds: string[] = [];
let adminCookie = '';
let mainCookie = '';
let coCookie = '';
let otherSchoolCookie = '';
const ids = {
  semester: '',
  foreignSemester: '',
  class10A: '',
  class10B: '',
  foreignClass: '',
  ddpk: '',
  other: '',
  foreignSubject: '',
  main: '',
  co: '',
  ani: '',
  budi: '',
  component: '',
};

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
async function join(label: string, sid: string, roles: string[]) {
  const u = await makeUser(label);
  const [m] = await app.platformDb.insert(member).values({ userId: u.id, schoolId: sid }).returning();
  await assignRoles(app.platformDb, m!.id, sid, roles);
  return { cookie: await login(u.email), memberId: m!.id };
}
const call = (
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  cookie: string,
  payload?: object,
  sid = schoolId,
) =>
  app.inject({
    method,
    url,
    headers: {
      cookie,
      'x-school-id': sid,
      origin,
      ...(payload ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload ? { payload } : {}),
  });

beforeAll(async () => {
  app = await buildApp(
    loadEnv({ ...process.env, NODE_ENV: 'test', PAYMENT_PROVIDER: 'dev', MIDTRANS_SERVER_KEY: '' }),
  );
  await app.ready();
  const db = app.platformDb;
  const [f] = await db
    .insert(foundation)
    .values({ name: 'Yayasan Pengampu', slug: `yp-${run}` })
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
  const make = async (slug: string) => {
    const [s] = await db
      .insert(school)
      .values({ foundationId, slug, name: `Sekolah ${slug}` })
      .returning();
    await seedSchoolRoles(db, s!.id);
    await db.insert(entitlement).values({
      schoolId: s!.id,
      moduleKey: 'grades',
      subscriptionId: sub!.id,
      validUntil: sub!.currentPeriodEnd,
    });
    return s!.id;
  };
  schoolId = await make(`cot-${run}`);
  otherId = await make(`cot-lain-${run}`);

  const year = async (sid: string) => {
    const [y] = await db
      .insert(academicYear)
      .values({
        schoolId: sid,
        name: '2000-2099',
        startsOn: '2000-01-01',
        endsOn: '2099-12-31',
        isActive: true,
      })
      .returning();
    const [sem] = await db
      .insert(semester)
      .values({
        schoolId: sid,
        academicYearId: y!.id,
        name: 'Ganjil',
        startsOn: '2000-01-01',
        endsOn: '2099-12-31',
        isActive: true,
      })
      .returning();
    return { yearId: y!.id, semesterId: sem!.id };
  };
  const main = await year(schoolId);
  const foreign = await year(otherId);
  ids.semester = main.semesterId;
  ids.foreignSemester = foreign.semesterId;
  const mkClass = async (sid: string, yearId: string, name: string) => {
    const [c] = await db
      .insert(classRoom)
      .values({ schoolId: sid, academicYearId: yearId, name, level: '10' })
      .returning();
    return c!.id;
  };
  ids.class10A = await mkClass(schoolId, main.yearId, 'X-A');
  ids.class10B = await mkClass(schoolId, main.yearId, 'X-B');
  ids.foreignClass = await mkClass(otherId, foreign.yearId, 'X-A');
  const mkSubject = async (sid: string, code: string, name: string) => {
    const [s] = await db.insert(subject).values({ schoolId: sid, code, name }).returning();
    return s!.id;
  };
  ids.ddpk = await mkSubject(schoolId, 'DDPK', 'DDPK');
  ids.other = await mkSubject(schoolId, 'IPA', 'IPA');
  ids.foreignSubject = await mkSubject(otherId, 'DDPK', 'DDPK');
  const mkStudent = async (name: string) => {
    const [s] = await db.insert(student).values({ schoolId, name, gender: 'L' }).returning();
    await db
      .insert(enrollment)
      .values({ schoolId, studentId: s!.id, classId: ids.class10A, academicYearId: main.yearId });
    return s!.id;
  };
  ids.ani = await mkStudent('Ani');
  ids.budi = await mkStudent('Budi');

  adminCookie = (await join('admin-co', schoolId, ['school_admin'])).cookie;
  const m = await join('guru-utama', schoolId, ['teacher']);
  mainCookie = m.cookie;
  const c = await join('guru-bersama', schoolId, ['teacher']);
  coCookie = c.cookie;
  otherSchoolCookie = (await join('admin-co-lain', otherId, ['school_admin'])).cookie;
  const [tMain] = await db
    .insert(teacher)
    .values({ schoolId, name: 'Pak Utama', memberId: m.memberId })
    .returning();
  const [tCo] = await db
    .insert(teacher)
    .values({ schoolId, name: 'Bu Bersama', memberId: c.memberId })
    .returning();
  ids.main = tMain!.id;
  ids.co = tCo!.id;
  await db
    .insert(teachingAssignment)
    .values({ schoolId, classId: ids.class10A, subjectId: ids.ddpk, teacherId: tMain!.id });
  // Komponen tunggal supaya nilai akhir = rata-rata semua penilaian.
  const comp = await call('POST', '/v1/grading/components', adminCookie, { name: 'Penilaian', weight: 100 });
  ids.component = comp.json().id;
});

afterAll(async () => {
  const db = app.platformDb;
  for (const sid of [schoolId, otherId]) {
    for (const table of [
      'audit_log',
      'score',
      'assessment',
      'grade_component',
      'grading_setting',
      'teaching_assignment_co_teacher',
      'teaching_assignment_history',
      'teaching_assignment',
      'enrollment',
      'class_room',
      'subject',
      'student',
      'teacher',
      'semester',
      'academic_year',
      'member',
      'role',
      'entitlement',
    ]) {
      await db.execute(sql`delete from ${sql.identifier(table)} where school_id = ${sid}`);
    }
    await db.delete(school).where(eq(school.id, sid));
  }
  await db.execute(sql`delete from subscription where foundation_id = ${foundationId}`);
  await db.delete(foundation).where(eq(foundation.id, foundationId));
  for (const uid of userIds) await db.delete(user).where(eq(user.id, uid));
  await app.close();
});

const coUrl = (teacherId = ids.co, classId = ids.class10A, subjectId = ids.ddpk) =>
  `/v1/classes/${classId}/assignments/${subjectId}/co-teachers/${teacherId}`;
const assessmentBody = (over: object = {}) => ({
  semesterId: ids.semester,
  classId: ids.class10A,
  subjectId: ids.ddpk,
  componentId: ids.component,
  title: 'Bagian A',
  date: '2026-08-01',
  maxScore: 100,
  ...over,
});
const recap = (cookie: string) =>
  call(
    'GET',
    `/v1/grading/recap?semesterId=${ids.semester}&classId=${ids.class10A}&subjectId=${ids.ddpk}`,
    cookie,
  );

describe('pengampu bersama', () => {
  it('sebelum ditambahkan: guru lain ditolak', async () => {
    expect((await call('POST', '/v1/assessments', coCookie, assessmentBody())).statusCode).toBe(403);
    expect((await call('GET', '/v1/grading/my-assignments', coCookie)).json().items).toEqual([]);
  });

  it('kelola: izin, validasi, idempoten, daftar, dan audit', async () => {
    // Hanya class:manage.
    expect((await call('PUT', coUrl(), mainCookie, { partLabel: 'X' })).statusCode).toBe(403);
    // Mapel tanpa guru utama.
    const noMain = await call('PUT', coUrl(ids.co, ids.class10B), adminCookie, {});
    expect([noMain.statusCode, noMain.json().error.code]).toEqual([400, 'no_main_teacher']);
    // Guru utama tidak jadi pengampu bersama.
    const same = await call('PUT', coUrl(ids.main), adminCookie, {});
    expect([same.statusCode, same.json().error.code]).toEqual([400, 'same_as_main']);
    // Guru tak dikenal / bagian terlalu panjang.
    expect(
      (await call('PUT', coUrl('00000000-0000-4000-8000-000000000000'), adminCookie, {})).statusCode,
    ).toBe(400);
    expect((await call('PUT', coUrl(), adminCookie, { partLabel: 'x'.repeat(81) })).statusCode).toBe(400);

    expect((await call('PUT', coUrl(), adminCookie, { partLabel: 'Sistem Komputer' })).statusCode).toBe(200);
    expect((await call('PUT', coUrl(), adminCookie, { partLabel: 'Dasar Desain Grafis' })).statusCode).toBe(
      200,
    );
    const list = await call(
      'GET',
      `/v1/classes/${ids.class10A}/assignments/${ids.ddpk}/co-teachers`,
      adminCookie,
    );
    expect(list.json()).toEqual([
      { teacherId: ids.co, teacherName: 'Bu Bersama', partLabel: 'Dasar Desain Grafis' },
    ]);
    const asg = (await call('GET', `/v1/classes/${ids.class10A}/assignments`, adminCookie)).json();
    expect(asg[0].teacherId).toBe(ids.main);
    expect(asg[0].coTeachers).toHaveLength(1);
    const audits = await app.platformDb.execute(
      sql`select action from audit_log where school_id = ${schoolId} and action = 'assignment.co_teacher_set'`,
    );
    expect(('rows' in audits ? audits.rows : audits).length).toBe(2);
    // Guru utama tidak bisa dilepas selama masih ada pengampu bersama.
    const rel = await call('DELETE', `/v1/classes/${ids.class10A}/assignments/${ids.ddpk}`, adminCookie);
    expect([rel.statusCode, rel.json().error.code]).toEqual([409, 'has_co_teachers']);
  });

  it('pengampu bersama menilai bagiannya, tetapi hanya di rombel dan mapel itu', async () => {
    const mine = (await call('GET', '/v1/grading/my-assignments', coCookie)).json();
    expect(mine.items).toEqual([{ classId: ids.class10A, subjectId: ids.ddpk }]);

    const a = await call(
      'POST',
      '/v1/assessments',
      coCookie,
      assessmentBody({ title: 'Dasar Desain', partLabel: 'Dasar Desain Grafis' }),
    );
    expect(a.statusCode).toBe(201);
    expect(a.json()).toMatchObject({ partLabel: 'Dasar Desain Grafis', teacherId: ids.co, canInput: true });
    const b = await call('POST', '/v1/assessments', mainCookie, assessmentBody({ title: 'Sistem Komputer' }));
    expect(b.statusCode).toBe(201);
    expect(b.json().partLabel).toBeUndefined();
    expect(b.json().teacherId).toBe(ids.main);

    // Skor kedua guru -> satu nilai akhir gabungan (rata-rata 80 dan 60 = 70).
    expect(
      (
        await call('PUT', `/v1/assessments/${a.json().id}/scores`, coCookie, {
          records: [{ studentId: ids.ani, value: 80 }],
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await call('PUT', `/v1/assessments/${b.json().id}/scores`, mainCookie, {
          records: [{ studentId: ids.ani, value: 60 }],
        })
      ).statusCode,
    ).toBe(200);
    const students = (await recap(coCookie)).json().students as { studentId: string; final: number | null }[];
    expect(students.find((s) => s.studentId === ids.ani)?.final).toBe(70);

    // Ubah label bagian.
    const upd = await call('PUT', `/v1/assessments/${a.json().id}`, coCookie, {
      componentId: ids.component,
      title: 'Dasar Desain',
      date: '2026-08-01',
      maxScore: 100,
      partLabel: 'Desain',
    });
    expect(upd.statusCode).toBe(200);
    expect(upd.json().partLabel).toBe('Desain');

    // Rombel lain dan mapel lain: ditolak.
    expect(
      (await call('POST', '/v1/assessments', coCookie, assessmentBody({ classId: ids.class10B }))).statusCode,
    ).toBe(403);
    expect(
      (await call('POST', '/v1/assessments', coCookie, assessmentBody({ subjectId: ids.other }))).statusCode,
    ).toBe(403);
    expect(
      (
        await call(
          'GET',
          `/v1/grading/recap?semesterId=${ids.semester}&classId=${ids.class10A}&subjectId=${ids.other}`,
          coCookie,
        )
      ).statusCode,
    ).toBe(403);
  });

  it('tidak bisa memfinalkan rapor, mengubah konfigurasi nilai, atau menulis deskripsi capaian', async () => {
    const fin = await call('POST', '/v1/report-cards/finalize', coCookie, {
      semesterId: ids.semester,
      classId: ids.class10A,
      force: true,
    });
    expect(fin.statusCode).toBe(403);
    expect(fin.json().error.code).not.toBe('module_disabled');
    expect(
      (
        await call('PUT', '/v1/grading/settings', coCookie, {
          kkm: 70,
          predicateA: 90,
          predicateB: 80,
          predicateC: 70,
        })
      ).statusCode,
    ).toBe(403);
    const narr = await call('PUT', '/v1/report-cards/narratives', coCookie, {
      semesterId: ids.semester,
      classId: ids.class10A,
      subjectId: ids.ddpk,
      items: [{ studentId: ids.ani, text: 'x' }],
    });
    expect(narr.statusCode).toBe(403);
  });

  it('ujian: lingkup mapel mengikuti pengampu bersama', async () => {
    const { subjectScope } = await import('./exam-lib');
    const { withTenant } = await import('@edusync/db');
    const scope = await withTenant(app.tenantDb, [schoolId], async (tx) =>
      subjectScope(tx, {
        schoolId,
        memberId: (await tx.select({ m: teacher.memberId }).from(teacher).where(eq(teacher.id, ids.co)))[0]!
          .m!,
        permissions: new Set(['exam:author']),
      } as never),
    );
    expect(scope).toEqual([ids.ddpk]);
  });

  it('lintas sekolah ditolak (RLS) dan pencabutan menutup akses', async () => {
    // Admin sekolah lain tidak bisa menyentuh kelas ini.
    expect((await call('PUT', coUrl(), otherSchoolCookie, {}, otherId)).statusCode).toBeGreaterThanOrEqual(
      400,
    );
    expect(
      (
        await call(
          'GET',
          `/v1/classes/${ids.class10A}/assignments/${ids.ddpk}/co-teachers`,
          otherSchoolCookie,
          undefined,
          otherId,
        )
      ).statusCode,
    ).toBe(404);
    // Rujukan sekolah lain di dalam sekolah sendiri: 400 invalid_reference.
    const foreign = await call('PUT', coUrl(ids.co, ids.class10A, ids.foreignSubject), adminCookie, {});
    expect(foreign.statusCode).toBe(400);

    expect((await call('DELETE', coUrl(), adminCookie)).statusCode).toBe(200);
    expect((await call('DELETE', coUrl(), adminCookie)).statusCode).toBe(404);
    expect((await call('GET', '/v1/grading/my-assignments', coCookie)).json().items).toEqual([]);
    expect((await call('POST', '/v1/assessments', coCookie, assessmentBody())).statusCode).toBe(403);
    // Penilaian yang sudah dibuat tetap ada dan nilai akhir tetap menggabungkan keduanya.
    const students = (await recap(mainCookie)).json().students as {
      studentId: string;
      final: number | null;
    }[];
    expect(students.find((s) => s.studentId === ids.ani)?.final).toBe(70);
  });
});
