import {
  academicYear,
  assessment,
  assessmentObjective,
  assignRoles,
  classRoom,
  entitlement,
  eq,
  foundation,
  gradeComponent,
  learningObjective,
  learningOutcome,
  member,
  school,
  seedSchoolRoles,
  semester,
  sql,
  subject,
  subscription,
  teacher,
  teachingAssignment,
  teachingAssignmentCoTeacher,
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

// Gabungkan mapel sebaran (SK, PD) menjadi satu mapel kelompok (DDK) dengan pengampu bersama.
const run = Math.random().toString(36).slice(2, 8);
const password = 'kata-sandi-uji-12345';
const origin = 'http://localhost:3000';

let app: Awaited<ReturnType<typeof buildApp>>;
let schoolId = '';
let foundationId = '';
const userIds: string[] = [];
let adminCookie = '';
let teacherCookie = '';
const ids = {
  year: '',
  semester: '',
  xa: '',
  xb: '',
  ddk: '',
  sk: '',
  pd: '',
  tA: '',
  tB: '',
  asSk: '',
  objSk: '',
};

const call = (method: 'POST', url: string, cookie: string, payload: object) =>
  app.inject({
    method,
    url,
    headers: { cookie, 'x-school-id': schoolId, origin, 'content-type': 'application/json' },
    payload,
  });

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
  return login.cookies.map((c) => `${c.name}=${c.value}`).join('; ');
}

beforeAll(async () => {
  app = await buildApp(
    loadEnv({ ...process.env, NODE_ENV: 'test', PAYMENT_PROVIDER: 'dev', MIDTRANS_SERVER_KEY: '' }),
  );
  await app.ready();
  const db = app.platformDb;
  const [f] = await db
    .insert(foundation)
    .values({ name: 'Yayasan Gabung', slug: `yg-${run}` })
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
    .values({ foundationId, slug: `gab-${run}`, name: 'SMK Gabung' })
    .returning();
  schoolId = s!.id;
  await seedSchoolRoles(db, schoolId);
  await db
    .insert(entitlement)
    .values({ schoolId, moduleKey: 'grades', subscriptionId: sub!.id, validUntil: sub!.currentPeriodEnd });
  const [y] = await db
    .insert(academicYear)
    .values({ schoolId, name: '2000-2099', startsOn: '2000-01-01', endsOn: '2099-12-31', isActive: true })
    .returning();
  ids.year = y!.id;
  const [sem] = await db
    .insert(semester)
    .values({
      schoolId,
      academicYearId: y!.id,
      name: 'Ganjil',
      startsOn: '2000-01-01',
      endsOn: '2099-12-31',
      isActive: true,
    })
    .returning();
  ids.semester = sem!.id;
  const mkClass = async (name: string) =>
    (await db.insert(classRoom).values({ schoolId, academicYearId: y!.id, name, level: 'X' }).returning())[0]!
      .id;
  ids.xa = await mkClass('X-A');
  ids.xb = await mkClass('X-B');
  const mkSubject = async (code: string, name: string) =>
    (await db.insert(subject).values({ schoolId, code, name }).returning())[0]!.id;
  ids.ddk = await mkSubject('DDK', 'Dasar-Dasar TJKT');
  ids.sk = await mkSubject('SK', 'Sistem Komputer');
  ids.pd = await mkSubject('PD', 'Pemrograman Dasar');
  ids.tA = (await db.insert(teacher).values({ schoolId, name: 'Pak A' }).returning())[0]!.id;
  ids.tB = (await db.insert(teacher).values({ schoolId, name: 'Bu B' }).returning())[0]!.id;
  await db.insert(teachingAssignment).values([
    { schoolId, classId: ids.xa, subjectId: ids.sk, teacherId: ids.tA },
    { schoolId, classId: ids.xa, subjectId: ids.pd, teacherId: ids.tB },
  ]);
  const [out] = await db
    .insert(learningOutcome)
    .values({ schoolId, subjectId: ids.sk, phase: 'E', description: 'CP Sistem Komputer' })
    .returning();
  ids.objSk = (
    await db
      .insert(learningObjective)
      .values({ schoolId, outcomeId: out!.id, description: 'TP SK 1' })
      .returning()
  )[0]!.id;
  const [comp] = await db
    .insert(gradeComponent)
    .values({ schoolId, name: 'Sumatif', weight: 100 })
    .returning();
  const [a] = await db
    .insert(assessment)
    .values({
      schoolId,
      semesterId: ids.semester,
      classId: ids.xa,
      subjectId: ids.sk,
      componentId: comp!.id,
      teacherId: ids.tA,
      title: 'PH SK',
      date: '2026-08-01',
    })
    .returning();
  ids.asSk = a!.id;
  await db.insert(assessmentObjective).values({ schoolId, assessmentId: a!.id, objectiveId: ids.objSk });
  adminCookie = await join('admin-gab', ['school_admin']);
  teacherCookie = await join('guru-gab', ['teacher']);
});

afterAll(async () => {
  const db = app.platformDb;
  for (const table of [
    'audit_log',
    'assessment_objective',
    'score',
    'assessment',
    'grade_component',
    'learning_objective',
    'learning_outcome',
    'teaching_assignment_co_teacher',
    'teaching_assignment_history',
    'teaching_assignment',
    'class_room',
    'subject',
    'teacher',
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

describe('gabungkan mapel', () => {
  const body = () => ({ targetSubjectId: ids.ddk, sourceSubjectIds: [ids.sk, ids.pd], classIds: [ids.xa] });

  it('hanya pengelola; tujuan tidak boleh termasuk asal', async () => {
    expect((await call('POST', '/v1/subjects/merge/preview', teacherCookie, body())).statusCode).toBe(403);
    const bad = await call('POST', '/v1/subjects/merge/preview', adminCookie, {
      ...body(),
      sourceSubjectIds: [ids.ddk],
    });
    expect(bad.statusCode).toBe(400);
    expect(bad.json().error.code).toBe('target_in_sources');
  });

  it('kelas lain di fase yang sama masih memakai mapel asal: diblokir', async () => {
    const [extra] = await app.platformDb
      .insert(teachingAssignment)
      .values({ schoolId, classId: ids.xb, subjectId: ids.sk, teacherId: ids.tA })
      .returning();
    const prev = await call('POST', '/v1/subjects/merge/preview', adminCookie, body());
    expect(prev.statusCode).toBe(200);
    expect(prev.json().blockers.map((b: { code: string }) => b.code)).toContain('curriculum_shared');
    const run1 = await call('POST', '/v1/subjects/merge', adminCookie, body());
    expect(run1.statusCode).toBe(409);
    expect(run1.json().error.code).toBe('merge_blocked');
    await app.platformDb.delete(teachingAssignment).where(eq(teachingAssignment.id, extra!.id));
  });

  it('memindahkan penugasan, penilaian (dengan bagian), dan CP/TP; guru mapel asal jadi pengampu bersama', async () => {
    const prev = await call('POST', '/v1/subjects/merge/preview', adminCookie, body());
    expect(prev.json().blockers).toEqual([]);
    expect(prev.json().counts).toMatchObject({ assignments: 2, assessments: 1, outcomes: 1 });

    const res = await call('POST', '/v1/subjects/merge', adminCookie, body());
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      classes: 1,
      assignmentsMoved: 2,
      coTeachers: 1,
      assessments: 1,
      outcomes: 1,
    });

    const db = app.platformDb;
    const assigns = await db.select().from(teachingAssignment).where(eq(teachingAssignment.classId, ids.xa));
    expect(assigns.map((a) => [a.subjectId, a.teacherId])).toEqual([[ids.ddk, ids.tA]]);
    const cos = await db
      .select()
      .from(teachingAssignmentCoTeacher)
      .where(eq(teachingAssignmentCoTeacher.classId, ids.xa));
    expect(cos.map((c) => [c.subjectId, c.teacherId, c.partLabel])).toEqual([
      [ids.ddk, ids.tB, 'Pemrograman Dasar'],
    ]);
    const [a] = await db.select().from(assessment).where(eq(assessment.id, ids.asSk));
    expect([a!.subjectId, a!.partLabel]).toEqual([ids.ddk, 'Sistem Komputer']);
    const [o] = await db.select().from(learningOutcome).where(eq(learningOutcome.schoolId, schoolId));
    expect(o!.subjectId).toBe(ids.ddk);
  });
});
