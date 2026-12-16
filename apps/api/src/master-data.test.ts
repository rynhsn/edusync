import {
  academicYear,
  assignRoles,
  curriculumSubjectAllocation,
  eq,
  foundation,
  member,
  school,
  seedSchoolRoles,
  sql,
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
let schoolId = '';
let otherSchoolId = '';
let foundationId = '';
let yearId = '';
let otherYearId = '';
const userIds: string[] = [];
let opCookie = '';
let teacherCookie = '';
let otherCookie = '';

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

async function member_(label: string, sid: string, roles: string[]) {
  const u = await makeUser(label);
  const [m] = await app.platformDb.insert(member).values({ userId: u.id, schoolId: sid }).returning();
  await assignRoles(app.platformDb, m!.id, sid, roles);
  return login(u.email);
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
  const [f] = await app.platformDb
    .insert(foundation)
    .values({ name: 'Yayasan Master', slug: `ym-${run}` })
    .returning();
  foundationId = f!.id;
  const ids: string[] = [];
  const years: string[] = [];
  for (const slug of [`mst-${run}`, `mst2-${run}`]) {
    const [s] = await app.platformDb.insert(school).values({ foundationId, slug, name: slug }).returning();
    await seedSchoolRoles(app.platformDb, s!.id);
    const [y] = await app.platformDb
      .insert(academicYear)
      .values({
        schoolId: s!.id,
        name: '2026/2027',
        startsOn: '2026-07-13',
        endsOn: '2027-06-30',
        isActive: true,
      })
      .returning();
    ids.push(s!.id);
    years.push(y!.id);
  }
  [schoolId, otherSchoolId] = ids as [string, string];
  [yearId, otherYearId] = years as [string, string];
  opCookie = await member_('operator-master', schoolId, ['operator']);
  teacherCookie = await member_('guru-master', schoolId, ['teacher']);
  otherCookie = await member_('operator-lain', otherSchoolId, ['operator']);
});

afterAll(async () => {
  for (const sid of [schoolId, otherSchoolId]) {
    for (const table of [
      'audit_log',
      'teaching_assignment',
      'school_curriculum',
      'semester',
      'calendar_event',
      'student_guardian',
      'guardian',
      'enrollment_change',
      'enrollment',
      'student',
      'teacher',
      'subject',
      'class_room',
      'program',
      'academic_year',
      'member',
      'role',
    ]) {
      await app.platformDb.execute(sql`delete from ${sql.identifier(table)} where school_id = ${sid}`);
    }
    await app.platformDb.delete(school).where(eq(school.id, sid));
  }
  await app.platformDb.delete(foundation).where(eq(foundation.id, foundationId));
  for (const uid of userIds) await app.platformDb.delete(user).where(eq(user.id, uid));
  await app.close();
});

describe('izin master data', () => {
  it('guru boleh membaca, tidak boleh mengubah; tanpa login ditolak', async () => {
    expect((await call('GET', '/v1/classes', teacherCookie)).statusCode).toBe(200);
    expect((await call('GET', '/v1/students', teacherCookie)).statusCode).toBe(200);
    expect((await call('GET', '/v1/subjects', teacherCookie)).statusCode).toBe(200);
    // Daftar guru hanya untuk pemegang teacher:read; guru biasa tidak.
    expect((await call('GET', '/v1/teachers', teacherCookie)).statusCode).toBe(403);
    for (const [url, body] of [
      ['/v1/classes', { academicYearId: yearId, name: 'X', level: '7' }],
      ['/v1/students', { name: 'Siswa', gender: 'L' }],
      ['/v1/subjects', { code: 'MTK', name: 'Matematika' }],
      ['/v1/teachers', { name: 'Guru' }],
    ] as const) {
      expect((await call('POST', url, teacherCookie, body)).statusCode, url).toBe(403);
    }
    expect((await app.inject('/v1/students')).statusCode).toBe(401);
  });
});

describe('kelas, jurusan, dan mapel', () => {
  it('membuat, mengubah, menolak duplikat, dan menolak menghapus yang masih dipakai', async () => {
    const prog = await call('POST', '/v1/programs', opCookie, {
      code: 'TKJ',
      name: 'Teknik Komputer dan Jaringan',
    });
    expect(prog.statusCode).toBe(201);
    expect((await call('POST', '/v1/programs', opCookie, { code: 'TKJ', name: 'Lain' })).statusCode).toBe(
      409,
    );

    const cls = await call('POST', '/v1/classes', opCookie, {
      academicYearId: yearId,
      programId: prog.json().id,
      name: 'X TKJ 1',
      level: 'X',
    });
    expect(cls.statusCode).toBe(201);
    expect(cls.json()).toMatchObject({
      name: 'X TKJ 1',
      programName: 'Teknik Komputer dan Jaringan',
      studentCount: 0,
    });
    const dup = await call('POST', '/v1/classes', opCookie, {
      academicYearId: yearId,
      name: 'X TKJ 1',
      level: 'X',
    });
    expect(dup.statusCode).toBe(409);

    const upd = await call('PUT', `/v1/classes/${cls.json().id}`, opCookie, {
      name: 'X TKJ A',
      level: 'X',
      programId: null,
    });
    expect(upd.statusCode).toBe(200);
    expect(upd.json()).toMatchObject({ name: 'X TKJ A', programId: null, programName: null });

    // Jurusan yang dipakai kelas tidak bisa dihapus; setelah kelas melepasnya bisa.
    const cls2 = await call('POST', '/v1/classes', opCookie, {
      academicYearId: yearId,
      programId: prog.json().id,
      name: 'XI TKJ 1',
      level: 'XI',
    });
    expect((await call('DELETE', `/v1/programs/${prog.json().id}`, opCookie)).statusCode).toBe(409);
    expect((await call('DELETE', `/v1/classes/${cls2.json().id}`, opCookie)).statusCode).toBe(200);
    expect((await call('DELETE', `/v1/programs/${prog.json().id}`, opCookie)).statusCode).toBe(200);

    const list = (await call('GET', `/v1/classes?academicYearId=${yearId}`, opCookie)).json();
    expect(list.map((c: { name: string }) => c.name)).toEqual(['X TKJ A']);
  });

  it('tahun ajaran atau jurusan sekolah lain ditolak', async () => {
    const res = await call('POST', '/v1/classes', opCookie, {
      academicYearId: otherYearId,
      name: 'Z',
      level: '7',
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('invalid_reference');
  });

  it('mapel: kode unik, ubah, dan hapus', async () => {
    const s = await call('POST', '/v1/subjects', opCookie, { code: 'MTK', name: 'Matematika' });
    expect(s.statusCode).toBe(201);
    expect((await call('POST', '/v1/subjects', opCookie, { code: 'MTK', name: 'Lagi' })).statusCode).toBe(
      409,
    );
    expect(
      (
        await call('PUT', `/v1/subjects/${s.json().id}`, opCookie, { code: 'MAT', name: 'Matematika Wajib' })
      ).json().code,
    ).toBe('MAT');
    expect((await call('DELETE', `/v1/subjects/${s.json().id}`, opCookie)).statusCode).toBe(200);
    expect((await call('DELETE', `/v1/subjects/${s.json().id}`, opCookie)).statusCode).toBe(404);
  });
});

describe('guru, siswa, dan penugasan', () => {
  it('siswa: tambah ke kelas, cari, pindah kelas, siklus hidup, dan hapus lunak', async () => {
    const a = (
      await call('POST', '/v1/classes', opCookie, { academicYearId: yearId, name: '7A', level: '7' })
    ).json();
    const b = (
      await call('POST', '/v1/classes', opCookie, { academicYearId: yearId, name: '7B', level: '7' })
    ).json();

    const ani = await call('POST', '/v1/students', opCookie, {
      name: 'Ani Lestari',
      nis: '1001',
      nisn: '0012345678',
      gender: 'P',
      birthDate: '2013-05-04',
      classId: a.id,
    });
    expect(ani.statusCode).toBe(201);
    expect(ani.json()).toMatchObject({
      name: 'Ani Lestari',
      classId: a.id,
      className: '7A',
      status: 'active',
    });
    const budi = (
      await call('POST', '/v1/students', opCookie, { name: 'Budi', nis: '1002', gender: 'L' })
    ).json();
    expect(budi.classId).toBeNull();

    // NIS atau NISN ganda ditolak; kosong boleh berulang.
    expect(
      (await call('POST', '/v1/students', opCookie, { name: 'Ganda', nis: '1001', gender: 'L' })).statusCode,
    ).toBe(409);
    expect(
      (await call('POST', '/v1/students', opCookie, { name: 'Tanpa Nomor 1', gender: 'L' })).statusCode,
    ).toBe(201);
    expect(
      (await call('POST', '/v1/students', opCookie, { name: 'Tanpa Nomor 2', gender: 'L' })).statusCode,
    ).toBe(201);

    // Cari dan saring.
    const byName = (await call('GET', '/v1/students?q=lestari', opCookie)).json();
    expect(byName.items.map((s: { name: string }) => s.name)).toEqual(['Ani Lestari']);
    expect((await call('GET', '/v1/students?q=1002', opCookie)).json().items[0].name).toBe('Budi');
    const inA = (await call('GET', `/v1/students?classId=${a.id}`, opCookie)).json();
    expect(inA.total).toBe(1);
    const paged = (await call('GET', '/v1/students?limit=2&offset=0', opCookie)).json();
    expect(paged.items).toHaveLength(2);
    expect(paged.total).toBeGreaterThanOrEqual(4);

    // Pindah kelas pada tahun ajaran yang sama mengganti kelas; jumlah siswa kelas ikut.
    const moved = await call('PUT', `/v1/students/${ani.json().id}/class`, opCookie, { classId: b.id });
    expect(moved.json()).toMatchObject({ classId: b.id, className: '7B' });
    const counts = (await call('GET', `/v1/classes?academicYearId=${yearId}`, opCookie)).json();
    expect(counts.find((c: { name: string }) => c.name === '7A').studentCount).toBe(0);
    expect(counts.find((c: { name: string }) => c.name === '7B').studentCount).toBe(1);
    expect((await call('DELETE', `/v1/classes/${b.id}`, opCookie)).statusCode).toBe(409);
    const out = await call('PUT', `/v1/students/${ani.json().id}/class`, opCookie, { classId: null });
    expect(out.json().classId).toBeNull();

    // Siklus hidup: lulus tetap terlihat; hapus menyembunyikan dan melepas NIS-nya dari daftar.
    const grad = await call('PUT', `/v1/students/${budi.id}`, opCookie, {
      name: 'Budi',
      nis: '1002',
      gender: 'L',
      status: 'graduated',
    });
    expect(grad.json().status).toBe('graduated');
    expect((await call('GET', '/v1/students?status=graduated', opCookie)).json().total).toBe(1);
    expect((await call('DELETE', `/v1/students/${budi.id}`, opCookie)).statusCode).toBe(200);
    expect((await call('GET', `/v1/students/${budi.id}`, opCookie)).statusCode).toBe(404);
    expect((await call('GET', '/v1/students?status=graduated', opCookie)).json().total).toBe(0);

    // Kelas sekolah lain tidak bisa dipakai.
    const otherClass = (
      await call(
        'POST',
        '/v1/classes',
        otherCookie,
        { academicYearId: otherYearId, name: 'Lain', level: '7' },
        otherSchoolId,
      )
    ).json();
    const cross = await call('PUT', `/v1/students/${ani.json().id}/class`, opCookie, {
      classId: otherClass.id,
    });
    expect(cross.statusCode).toBe(400);
  });

  it('guru dan penugasan: NIP unik, tetapkan, ganti, lepas, dan tidak bisa dihapus saat masih mengampu', async () => {
    const t1 = (await call('POST', '/v1/teachers', opCookie, { name: 'Pak Dodi', nip: '1980' })).json();
    const t2 = (await call('POST', '/v1/teachers', opCookie, { name: 'Bu Eka' })).json();
    expect((await call('POST', '/v1/teachers', opCookie, { name: 'Ganda', nip: '1980' })).statusCode).toBe(
      409,
    );
    expect((await call('GET', '/v1/teachers?q=dodi', opCookie)).json()).toHaveLength(1);
    const titled = (
      await call('PUT', `/v1/teachers/${t1.id}`, opCookie, {
        name: 'Pak Dodi',
        nip: '1980',
        titlePrefix: ' Dr. ',
        titleSuffix: 'S.Pd., M.Pd.',
      })
    ).json();
    expect(titled).toMatchObject({ titlePrefix: 'Dr.', fullName: 'Dr. Pak Dodi, S.Pd., M.Pd.' });
    expect((await call('GET', '/v1/teachers?q=dodi', opCookie)).json()[0].fullName).toBe(
      'Dr. Pak Dodi, S.Pd., M.Pd.',
    );

    const cls = (
      await call('POST', '/v1/classes', opCookie, { academicYearId: yearId, name: '8A', level: '8' })
    ).json();
    const mapel = (await call('POST', '/v1/subjects', opCookie, { code: 'IPA', name: 'IPA' })).json();
    const path = `/v1/classes/${cls.id}/assignments/${mapel.id}`;
    expect((await call('PUT', path, opCookie, { teacherId: t1.id })).statusCode).toBe(200);
    expect((await call('PUT', path, opCookie, { teacherId: t2.id })).statusCode).toBe(200);
    const list = (await call('GET', `/v1/classes/${cls.id}/assignments`, opCookie)).json();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ subjectCode: 'IPA', teacherName: 'Bu Eka' });

    // Pemetaan tahun ajaran: kelas (tingkat, jurusan), pasangan kelas–mapel, dan struktur kurikulum.
    await app.platformDb
      .insert(curriculumSubjectAllocation)
      .values({ schoolId, academicYearId: yearId, levelCode: '8', subjectId: mapel.id, weeklyPeriods: 4 });
    const map = (await call('GET', `/v1/academic-years/${yearId}/mapping`, teacherCookie)).json();
    expect(map.classes).toContainEqual({ id: cls.id, name: '8A', level: '8', programId: null });
    expect(map.assignments).toContainEqual({ classId: cls.id, subjectId: mapel.id });
    expect(map.allocations).toContainEqual({ levelCode: '8', programId: null, subjectId: mapel.id });
    const other = (await call('GET', `/v1/academic-years/${otherYearId}/mapping`, opCookie)).json();
    expect(other).toEqual({ classes: [], assignments: [], allocations: [] });
    await app.platformDb.execute(
      sql`delete from curriculum_subject_allocation where school_id = ${schoolId}`,
    );

    expect((await call('DELETE', `/v1/teachers/${t2.id}`, opCookie)).statusCode).toBe(409);
    expect((await call('DELETE', `/v1/subjects/${mapel.id}`, opCookie)).statusCode).toBe(409);
    expect((await call('DELETE', `/v1/classes/${cls.id}`, opCookie)).statusCode).toBe(409);
    expect((await call('DELETE', path, opCookie)).statusCode).toBe(200);
    expect((await call('DELETE', path, opCookie)).statusCode).toBe(404);
    expect((await call('DELETE', `/v1/teachers/${t2.id}`, opCookie)).statusCode).toBe(200);
  });
});

describe('isolasi antar sekolah', () => {
  it('data sekolah lain tidak terlihat dan tidak bisa diubah', async () => {
    const mine = (await call('POST', '/v1/subjects', opCookie, { code: 'ISO', name: 'Milik Saya' })).json();
    const theirs = (
      await call(
        'POST',
        '/v1/students',
        otherCookie,
        { name: 'Siswa Sekolah Lain', gender: 'P' },
        otherSchoolId,
      )
    ).json();

    const students = (await call('GET', '/v1/students', opCookie)).json();
    expect(students.items.find((s: { id: string }) => s.id === theirs.id)).toBeUndefined();
    expect((await call('GET', `/v1/students/${theirs.id}`, opCookie)).statusCode).toBe(404);
    expect((await call('DELETE', `/v1/students/${theirs.id}`, opCookie)).statusCode).toBe(404);
    expect(
      (
        await call(
          'PUT',
          `/v1/subjects/${mine.id}`,
          otherCookie,
          { code: 'X', name: 'Diubah' },
          otherSchoolId,
        )
      ).statusCode,
    ).toBe(404);
    // Kode yang sama boleh dipakai di dua sekolah.
    expect(
      (await call('POST', '/v1/subjects', otherCookie, { code: 'ISO', name: 'Punya Lain' }, otherSchoolId))
        .statusCode,
    ).toBe(201);
  });
});

describe('tahun ajaran aktif', () => {
  it('tahun pertama otomatis aktif; mengaktifkan yang lain menonaktifkan sebelumnya; hanya pemegang izin', async () => {
    const sid = otherSchoolId;
    // Sekolah ini sudah punya tahun aktif dari beforeAll; tahun baru tidak otomatis aktif.
    const next = (
      await call(
        'POST',
        '/v1/academic-years',
        otherCookie,
        { name: '2027/2028', startsOn: '2027-07-12', endsOn: '2028-06-30' },
        sid,
      )
    ).json();
    expect(next.isActive).toBe(false);

    expect((await call('PUT', `/v1/academic-years/${next.id}/activate`, teacherCookie)).statusCode).toBe(403);
    const res = await call('PUT', `/v1/academic-years/${next.id}/activate`, otherCookie, undefined, sid);
    expect(res.statusCode).toBe(200);
    expect(res.json().isActive).toBe(true);
    const list = (await call('GET', '/v1/academic-years', otherCookie, undefined, sid)).json();
    expect(list.filter((y: { isActive: boolean }) => y.isActive)).toHaveLength(1);
    expect(list.find((y: { isActive: boolean }) => y.isActive).id).toBe(next.id);

    // Tahun ajaran sekolah lain tidak terjangkau.
    expect(
      (await call('PUT', `/v1/academic-years/${yearId}/activate`, otherCookie, undefined, sid)).statusCode,
    ).toBe(404);
  });
});

describe('impor siswa', () => {
  const importRows = (cookie: string, rows: object[], dryRun: boolean, sid = schoolId) =>
    call('POST', '/v1/students/import', cookie, { dryRun, rows }, sid);
  const r = (row: number, over: Record<string, string> = {}) => ({
    row,
    name: `Siswa ${row}`,
    nis: `9${row}`,
    nisn: '',
    gender: 'L',
    birthDate: '',
    className: '',
    ...over,
  });

  it('hanya pemegang student:manage', async () => {
    expect((await importRows(teacherCookie, [r(2)], true)).statusCode).toBe(403);
    expect((await app.inject({ method: 'POST', url: '/v1/students/import' })).statusCode).toBe(401);
  });

  it('pratinjau melaporkan kesalahan per baris dan tidak menyimpan apa pun', async () => {
    await call('POST', '/v1/classes', opCookie, { academicYearId: yearId, name: 'Impor 7A', level: '7' });
    await call('POST', '/v1/students', opCookie, { name: 'Sudah Ada', nis: '9001', gender: 'P' });
    const rows = [
      r(2, { nis: '9100', className: 'impor 7a', gender: 'Laki-laki', birthDate: '2013-02-03' }), // valid (kelas tak peka huruf)
      r(3, { name: '' }),
      r(4, { gender: 'X' }),
      r(5, { nis: '9001' }), // sudah dipakai di sekolah
      r(6, { nis: '9100' }), // ganda dengan baris 2
      r(7, { birthDate: '03/02/2013' }),
      r(8, { className: 'Kelas Hantu' }),
      r(9, { nis: 'ab cd' }),
    ];
    const res = await importRows(opCookie, rows, true);
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body).toMatchObject({ total: 8, valid: 1, imported: 0 });
    const byRow = (n: number) => body.errors.filter((e: { row: number }) => e.row === n);
    expect(byRow(3)[0].field).toBe('name');
    expect(byRow(4)[0].field).toBe('gender');
    expect(byRow(5)[0].message).toContain('sudah dipakai');
    expect(byRow(6)[0].message).toContain('baris 2');
    expect(byRow(7)[0].field).toBe('birthDate');
    expect(byRow(8)[0].field).toBe('className');
    expect(byRow(9)[0].field).toBe('nis');
    expect(byRow(2)).toHaveLength(0);

    // Tidak ada yang tersimpan, juga bila dryRun salah tetapi ada baris cacat.
    const attempt = await importRows(opCookie, rows, false);
    expect(attempt.json().imported).toBe(0);
    const after = (await call('GET', '/v1/students?q=Siswa', opCookie)).json();
    expect(after.total).toBe(0);
  });

  it('menyimpan semua baris yang valid sekaligus beserta penempatan kelasnya', async () => {
    const rows = [
      r(2, { nis: '9201', className: 'Impor 7A', gender: 'P' }),
      r(3, { nis: '9202', nisn: '0099887766', birthDate: '2012-12-31', gender: 'perempuan' }),
      r(4, { nis: '' }),
    ];
    const res = await importRows(opCookie, rows, false);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ total: 3, valid: 3, imported: 3, errors: [] });

    const list = (await call('GET', '/v1/students?q=Siswa', opCookie)).json();
    expect(list.total).toBe(3);
    const s2 = list.items.find((s: { nis: string }) => s.nis === '9201');
    expect(s2).toMatchObject({ className: 'Impor 7A', gender: 'P' });
    expect(list.items.find((s: { nis: string }) => s.nis === '9202')).toMatchObject({
      nisn: '0099887766',
      birthDate: '2012-12-31',
      className: null,
    });

    // Mengimpor ulang file yang sama ditolak (NIS sudah ada), tanpa duplikat.
    const again = await importRows(opCookie, rows, false);
    expect(again.json().imported).toBe(0);
    expect(again.json().errors.length).toBeGreaterThan(0);
    expect((await call('GET', '/v1/students?q=Siswa', opCookie)).json().total).toBe(3);
  });

  it('data pelengkap rapor: impor, buat murid, dan tolak Anak ke- di luar 1-30', async () => {
    const supp = {
      familyStatus: 'Anak kandung',
      childOrder: '2',
      previousSchool: 'SD Negeri 1',
      admittedClass: 'VII',
      admittedOn: '2024-07-15',
    };
    const res = await importRows(opCookie, [r(2, { name: 'Pelengkap Satu', nis: '9701', ...supp })], false);
    expect(res.json()).toMatchObject({ imported: 1, errors: [] });
    const [row] = (await call('GET', '/v1/students/export?q=Pelengkap', opCookie)).json().items;
    expect(row).toMatchObject({ ...supp, childOrder: 2 });

    const bad = await importRows(opCookie, [r(3, { nis: '9702', childOrder: '0' })], true);
    expect(bad.json().errors[0]).toMatchObject({ row: 3, field: 'childOrder' });

    const body = { name: 'Pelengkap Dua', nis: '9703', gender: 'P', ...supp, childOrder: 3 };
    const created = await call('POST', '/v1/students', opCookie, body);
    expect(created.statusCode).toBe(201);
    expect(created.json()).toMatchObject({ ...supp, childOrder: 3 });
    const rejected = await call('POST', '/v1/students', opCookie, { ...body, nis: '9704', childOrder: 0 });
    expect(rejected.statusCode).toBe(400);
  });

  it('data diri dan dua wali; wali dipakai ulang untuk kakak-adik; ekspor mengembalikan wali', async () => {
    const full = (row: number, over: Record<string, string> = {}) =>
      r(row, {
        nis: `95${row}`,
        nik: `320101010101${String(row).padStart(4, '0')}`,
        birthPlace: 'Bandung',
        religion: 'Kristen',
        address: 'Jl. Merdeka 1',
        phone: '0812-3456-7890',
        email: 'Anak@Example.test',
        g1Name: 'Pak Budi',
        g1Phone: '081299990001',
        g2Name: 'Bu Sari',
        g2Relation: 'ibu',
        g2Phone: '+62 812 9999 0002',
        ...over,
      });
    const rows = [
      full(2, { name: 'Kakak Siswa' }),
      full(3, { name: 'Adik Siswa', g2Name: '', g2Relation: '', g2Phone: '' }),
    ];

    // Pratinjau tidak menyimpan.
    const dry = await importRows(opCookie, rows, true);
    expect(dry.json()).toMatchObject({ valid: 2, imported: 0, errors: [] });
    expect((await call('GET', '/v1/students?q=Adik', opCookie)).json().total).toBe(0);

    const res = await importRows(opCookie, rows, false);
    expect(res.json()).toMatchObject({ imported: 2, errors: [] });

    const exp = await call('GET', '/v1/students/export?q=Siswa', opCookie);
    expect(exp.statusCode).toBe(200);
    const items = exp.json().items as {
      name: string;
      nik: string;
      religion: string;
      phone: string;
      email: string;
      guardians: { name: string; relation: string; phone: string; isPrimary: boolean }[];
    }[];
    const kakak = items.find((s) => s.name === 'Kakak Siswa');
    const adik = items.find((s) => s.name === 'Adik Siswa');
    expect(kakak).toMatchObject({
      nik: '3201010101010002',
      nikMasked: '************0002',
      religion: 'christian',
      phone: '6281234567890',
      email: 'anak@example.test',
    });
    expect(kakak?.guardians).toMatchObject([
      { name: 'Pak Budi', relation: 'father', phone: '6281299990001', isPrimary: true },
      { name: 'Bu Sari', relation: 'mother', phone: '6281299990002', isPrimary: false },
    ]);
    expect(adik?.guardians).toHaveLength(1);

    // Wali bapak dipakai bersama: hanya dua wali di sekolah dari dua siswa.
    const g = (await call('GET', '/v1/guardians?q=62812999900', opCookie)).json();
    expect(g).toHaveLength(2);

    // Siswa lain memakai kembali wali yang sudah ada di sekolah menurut telepon.
    const later = await importRows(opCookie, [full(4, { name: 'Siswa Susulan', nis: '9504' })], false);
    expect(later.json().imported).toBe(1);
    expect((await call('GET', '/v1/guardians?q=62812999900', opCookie)).json()).toHaveLength(2);

    // Rute statis tidak bentrok dengan /v1/students/:id.
    expect((await call('GET', '/v1/students/export?status=graduated', opCookie)).json().items).toEqual([]);
    const asTeacher = await call('GET', '/v1/students/export?q=Kakak', teacherCookie);
    expect(asTeacher.statusCode).toBe(200);
    // Guru hanya boleh membaca: NIK tersamar, tidak utuh.
    expect(asTeacher.json().items[0]).toMatchObject({ nik: null, nikMasked: '************0002' });
    expect(asTeacher.body).not.toContain('3201010101010002');

    // NIK siswa ganda di file atau yang sudah terpakai ditolak per baris.
    const dup = await importRows(
      opCookie,
      [full(7, { nis: '9507', name: 'Siswa NIK Ganda', nik: '3201010101010002' })],
      true,
    );
    expect(dup.json().errors).toMatchObject([{ row: 7, field: 'nik' }]);
    const inFile = await importRows(
      opCookie,
      [full(8, { nis: '9508', nik: '3201010101019998' }), full(9, { nis: '9509', nik: '3201010101019998' })],
      true,
    );
    expect(inFile.json().errors).toMatchObject([{ row: 9, field: 'nik' }]);
  });

  it('galat data diri dan wali dilaporkan per baris', async () => {
    const rows = [
      r(2, { nik: '123' }),
      r(3, { phone: 'abc' }),
      r(4, { email: 'bukan-email' }),
      r(5, { religion: 'Pagan' }),
      r(6, { g1Phone: '081299900011' }), // nama wali kosong
      r(7, { g1Name: 'Wali', g1Relation: 'Kakek' }),
      r(8, { g1Name: 'Wali', g1Phone: '12' }),
      r(9, { g1Name: 'Wali', g1Phone: '081211112222', g2Name: 'Wali Dua', g2Phone: '+6281211112222' }),
    ];
    const body = (await importRows(opCookie, rows, true)).json();
    expect(body.valid).toBe(0);
    const field = (n: number) =>
      body.errors.filter((e: { row: number }) => e.row === n).map((e: { field: string }) => e.field);
    expect(field(2)).toEqual(['nik']);
    expect(field(3)).toEqual(['phone']);
    expect(field(4)).toEqual(['email']);
    expect(field(5)).toEqual(['religion']);
    expect(field(6)).toEqual(['g1Name']);
    expect(field(7)).toEqual(['g1Relation']);
    expect(field(8)).toEqual(['g1Phone']);
    expect(field(9)).toEqual(['g2Phone']);
  });

  it('batas jumlah baris dan isolasi sekolah', async () => {
    const many = Array.from({ length: 1001 }, (_, i) => r(i + 2, { nis: `x${i}` }));
    expect((await importRows(opCookie, many, true)).statusCode).toBe(400);
    expect((await importRows(opCookie, [], true)).statusCode).toBe(400);

    // NIS yang dipakai di sekolah lain tidak dianggap bentrok.
    const res = await importRows(otherCookie, [r(2, { nis: '9201' })], false, otherSchoolId);
    expect(res.json()).toMatchObject({ imported: 1, errors: [] });
  });
});

describe('impor guru', () => {
  const importRows = (cookie: string, rows: object[], dryRun: boolean, sid = schoolId) =>
    call('POST', '/v1/teachers/import', cookie, { dryRun, rows }, sid);
  const r = (row: number, over: Record<string, string> = {}) => ({
    row,
    name: `Guru ${row}`,
    nip: `77${row}`,
    status: '',
    ...over,
  });

  it('izin, pratinjau berisi kesalahan per baris, dan tidak ada yang tersimpan bila ada yang cacat', async () => {
    expect((await importRows(teacherCookie, [r(2)], true)).statusCode).toBe(403);
    await call('POST', '/v1/teachers', opCookie, { name: 'Sudah Ada', nip: '7700' });
    const rows = [
      r(2),
      r(3, { name: '' }),
      r(4, { nip: '7700' }),
      r(5, { nip: '772' }),
      r(6, { status: 'cuti' }),
      r(7, { nip: 'a b' }),
    ];
    const res = await importRows(opCookie, rows, true);
    const body = res.json();
    expect(body).toMatchObject({ total: 6, valid: 1, imported: 0 });
    const field = (n: number) => body.errors.find((e: { row: number }) => e.row === n)?.field;
    expect([field(3), field(4), field(5), field(6), field(7)]).toEqual([
      'name',
      'nip',
      'nip',
      'status',
      'nip',
    ]);
    expect((await importRows(opCookie, rows, false)).json().imported).toBe(0);
    expect((await call('GET', '/v1/teachers?q=Guru', opCookie)).json()).toHaveLength(0);
  });

  it('menyimpan semua guru valid dan menolak impor ulang', async () => {
    const rows = [r(2), r(3, { status: 'Nonaktif' }), r(4, { nip: '' })];
    const res = await importRows(opCookie, rows, false);
    expect(res.json()).toMatchObject({ total: 3, valid: 3, imported: 3, errors: [] });
    const list = (await call('GET', '/v1/teachers?q=Guru', opCookie)).json();
    expect(list).toHaveLength(3);
    expect(list.find((t: { nip: string }) => t.nip === '773').status).toBe('inactive');
    expect((await importRows(opCookie, rows, false)).json().imported).toBe(0);
    // Sekolah lain boleh memakai NIP yang sama.
    expect((await importRows(otherCookie, [r(2)], false, otherSchoolId)).json().imported).toBe(1);
  });
});

describe('wali murid', () => {
  const guardiansOf = async (studentId: string) =>
    (await call('GET', `/v1/students/${studentId}/guardians`, opCookie)).json();

  it('menambah wali baru, menormalkan telepon, dan wali pertama otomatis utama', async () => {
    const s = (await call('POST', '/v1/students', opCookie, { name: 'Anak Wali', gender: 'L' })).json();
    const added = await call('POST', `/v1/students/${s.id}/guardians`, opCookie, {
      name: 'Bapak Wali',
      phone: '0812-3456-7890',
      email: 'Bapak@Example.test',
      relation: 'father',
    });
    expect(added.statusCode).toBe(201);
    expect(added.json()).toEqual([
      expect.objectContaining({
        name: 'Bapak Wali',
        phone: '6281234567890',
        email: 'bapak@example.test',
        relation: 'father',
        isPrimary: true,
        studentCount: 1,
      }),
    ]);
    expect(
      (
        await call('POST', `/v1/students/${s.id}/guardians`, opCookie, {
          name: 'X',
          phone: 'abc',
          relation: 'other',
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (await call('POST', `/v1/students/${s.id}/guardians`, opCookie, { relation: 'other' })).statusCode,
    ).toBe(400);
  });

  it('wali utama hanya satu; mengganti, melepas, dan wali yatim ikut terhapus', async () => {
    const s = (await call('POST', '/v1/students', opCookie, { name: 'Anak Dua Wali', gender: 'P' })).json();
    const add = (body: object) => call('POST', `/v1/students/${s.id}/guardians`, opCookie, body);
    const ayah = (await add({ name: 'Ayah', relation: 'father' })).json()[0];
    const ibu = (await add({ name: 'Ibu', relation: 'mother', isPrimary: true })).json();
    expect(ibu.find((g: { name: string }) => g.name === 'Ibu').isPrimary).toBe(true);
    expect(ibu.find((g: { name: string }) => g.name === 'Ayah').isPrimary).toBe(false);

    // Ganda ditolak.
    expect((await add({ guardianId: ayah.guardianId, relation: 'father' })).statusCode).toBe(409);

    // Ubah menjadikan Ayah utama.
    const changed = await call('PUT', `/v1/students/${s.id}/guardians/${ayah.guardianId}`, opCookie, {
      relation: 'father',
      isPrimary: true,
    });
    expect(
      changed
        .json()
        .filter((g: { isPrimary: boolean }) => g.isPrimary)
        .map((g: { name: string }) => g.name),
    ).toEqual(['Ayah']);

    // Melepas wali utama memindahkan tanda ke wali lain.
    expect(
      (await call('DELETE', `/v1/students/${s.id}/guardians/${ayah.guardianId}`, opCookie)).statusCode,
    ).toBe(200);
    const left = await guardiansOf(s.id);
    expect(left).toHaveLength(1);
    expect(left[0]).toMatchObject({ name: 'Ibu', isPrimary: true });
    expect(
      (await call('DELETE', `/v1/students/${s.id}/guardians/${ayah.guardianId}`, opCookie)).statusCode,
    ).toBe(404);
    // Wali yang tak menaungi siapa pun lagi hilang dari pencarian.
    expect((await call('GET', '/v1/guardians?q=Ayah', opCookie)).json()).toHaveLength(0);
  });

  it('kakak-adik berbagi satu wali, dan mengubah wali berlaku untuk keduanya', async () => {
    const kakak = (await call('POST', '/v1/students', opCookie, { name: 'Kakak', gender: 'L' })).json();
    const adik = (await call('POST', '/v1/students', opCookie, { name: 'Adik', gender: 'P' })).json();
    const g = (
      await call('POST', `/v1/students/${kakak.id}/guardians`, opCookie, {
        name: 'Ibu Bersama',
        phone: '081200001111',
        relation: 'mother',
      })
    ).json()[0];

    const found = (await call('GET', '/v1/guardians?q=Bersama', opCookie)).json();
    expect(found).toEqual([{ id: g.guardianId, name: 'Ibu Bersama', phone: '6281200001111' }]);
    const linked = await call('POST', `/v1/students/${adik.id}/guardians`, opCookie, {
      guardianId: g.guardianId,
      relation: 'mother',
    });
    expect(linked.json()[0].studentCount).toBe(2);

    const edit = await call('PUT', `/v1/guardians/${g.guardianId}`, opCookie, {
      name: 'Ibu Bersama Baru',
      phone: '+62 812 0000 2222',
      email: '',
    });
    expect(edit.json()).toMatchObject({
      name: 'Ibu Bersama Baru',
      phone: '6281200002222',
      email: null,
    });
    expect((await guardiansOf(kakak.id))[0].name).toBe('Ibu Bersama Baru');

    // Wali tetap ada selama masih menaungi salah satu siswa.
    await call('DELETE', `/v1/students/${kakak.id}/guardians/${g.guardianId}`, opCookie);
    expect((await guardiansOf(adik.id))[0].name).toBe('Ibu Bersama Baru');
  });

  it('izin dan isolasi sekolah', async () => {
    const s = (await call('POST', '/v1/students', opCookie, { name: 'Anak Izin', gender: 'L' })).json();
    expect((await call('GET', `/v1/students/${s.id}/guardians`, teacherCookie)).statusCode).toBe(200);
    expect(
      (await call('POST', `/v1/students/${s.id}/guardians`, teacherCookie, { name: 'X', relation: 'other' }))
        .statusCode,
    ).toBe(403);

    const g = (
      await call('POST', `/v1/students/${s.id}/guardians`, opCookie, {
        name: 'Wali Rahasia',
        relation: 'guardian',
      })
    ).json()[0];
    expect(
      (await call('GET', `/v1/students/${s.id}/guardians`, otherCookie, undefined, otherSchoolId)).statusCode,
    ).toBe(404);
    expect(
      (await call('GET', '/v1/guardians?q=Rahasia', otherCookie, undefined, otherSchoolId)).json(),
    ).toHaveLength(0);
    expect(
      (await call('PUT', `/v1/guardians/${g.guardianId}`, otherCookie, { name: 'Diubah' }, otherSchoolId))
        .statusCode,
    ).toBe(404);
    const ownStudent = (
      await call('POST', '/v1/students', otherCookie, { name: 'Siswa Lain', gender: 'L' }, otherSchoolId)
    ).json();
    const cross = await call(
      'POST',
      `/v1/students/${ownStudent.id}/guardians`,
      otherCookie,
      { guardianId: g.guardianId, relation: 'other' },
      otherSchoolId,
    );
    expect(cross.statusCode).toBe(404);
  });
});

describe('bank data kurikulum', () => {
  it('menampilkan acuan, mengadopsi mapel (lewati yang sudah ada), dan mencatat adopsi', async () => {
    const ref = await call('GET', '/v1/reference/curricula', opCookie);
    expect(ref.statusCode).toBe(200);
    const merdeka = ref.json().curricula.find((c: { key: string }) => c.key === 'merdeka');
    const smp = merdeka.levels.find((l: { levelGroup: string }) => l.levelGroup === 'smp');
    expect(smp.subjects.map((s: { code: string }) => s.code)).toContain('MTK');
    expect(ref.json().adopted).toEqual([]);

    // Mapel dengan kode yang sama sudah ada: dilewati dan tidak ditimpa.
    await call('POST', '/v1/subjects', opCookie, { code: 'BIN', name: 'Bahasa Indonesia (sekolah)' });
    const adopt = await call('POST', '/v1/curricula/adopt', opCookie, {
      curriculumKey: 'merdeka',
      levelGroup: 'smp',
      subjectCodes: ['MTK', 'BIN', 'SBD'],
    });
    expect(adopt.json()).toEqual({ created: 2, skipped: 1 });
    const subjects = (await call('GET', '/v1/subjects', opCookie)).json();
    expect(subjects.find((s: { code: string }) => s.code === 'BIN').name).toBe('Bahasa Indonesia (sekolah)');
    expect(subjects.map((s: { code: string }) => s.code)).toEqual(expect.arrayContaining(['MTK', 'SBD']));

    // Adopsi ulang aman; semua mapel jenjang diadopsi bila daftar kode tidak diberikan.
    const again = await call('POST', '/v1/curricula/adopt', opCookie, {
      curriculumKey: 'merdeka',
      levelGroup: 'smp',
    });
    expect(again.json().created).toBe(smp.subjects.length - 4);
    const after = (await call('GET', '/v1/reference/curricula', opCookie)).json();
    expect(after.adopted).toEqual([expect.objectContaining({ curriculumKey: 'merdeka', levelGroup: 'smp' })]);
  });

  it('kurikulum tidak dikenal 404, izin dijaga, dan adopsi sekolah lain terpisah', async () => {
    expect(
      (await call('POST', '/v1/curricula/adopt', opCookie, { curriculumKey: 'tidak-ada', levelGroup: 'smp' }))
        .statusCode,
    ).toBe(404);
    expect(
      (await call('POST', '/v1/curricula/adopt', teacherCookie, { curriculumKey: 'k13', levelGroup: 'smp' }))
        .statusCode,
    ).toBe(403);
    expect((await call('GET', '/v1/reference/curricula', teacherCookie)).statusCode).toBe(200);
    const other = (
      await call('GET', '/v1/reference/curricula', otherCookie, undefined, otherSchoolId)
    ).json();
    expect(other.adopted).toEqual([]);
    // Tabel acuan tidak bisa ditulis peran aplikasi.
    await expect(
      app.tenantDb.execute(sql`insert into ref_curriculum (key, name) values ('x', 'x')`),
    ).rejects.toThrow();
  });
});

describe('semester', () => {
  it('membuat dua semester otomatis, mengaktifkan, mengubah, dan menghapus', async () => {
    const year = (
      await call('POST', '/v1/academic-years', opCookie, {
        name: '2030/2031',
        startsOn: '2030-07-15',
        endsOn: '2031-06-30',
      })
    ).json();
    const made = await call('POST', `/v1/academic-years/${year.id}/semesters/default`, opCookie);
    expect(made.statusCode).toBe(201);
    const [ganjil, genap] = made.json();
    expect(ganjil).toMatchObject({ name: 'Ganjil', startsOn: '2030-07-15' });
    expect(genap).toMatchObject({ name: 'Genap', endsOn: '2031-06-30' });
    // Berurutan tanpa celah dan tanpa tumpang tindih.
    expect(
      new Date(`${genap.startsOn}T00:00:00Z`).getTime() - new Date(`${ganjil.endsOn}T00:00:00Z`).getTime(),
    ).toBe(86_400_000);
    expect((await call('POST', `/v1/academic-years/${year.id}/semesters/default`, opCookie)).statusCode).toBe(
      409,
    );

    // Aktifkan: semester dan tahun ajarannya ikut aktif, hanya satu aktif.
    const act = await call('PUT', `/v1/semesters/${genap.id}/activate`, opCookie);
    expect(act.json().isActive).toBe(true);
    const list = (await call('GET', `/v1/semesters?academicYearId=${year.id}`, opCookie)).json();
    expect(
      list.filter((s: { isActive: boolean }) => s.isActive).map((s: { name: string }) => s.name),
    ).toEqual(['Genap']);
    const years = (await call('GET', '/v1/academic-years', opCookie)).json();
    expect(years.find((y: { id: string }) => y.id === year.id).isActive).toBe(true);
    expect(years.filter((y: { isActive: boolean }) => y.isActive)).toHaveLength(1);

    expect((await call('DELETE', `/v1/semesters/${genap.id}`, opCookie)).statusCode).toBe(409);
    expect((await call('DELETE', `/v1/semesters/${ganjil.id}`, opCookie)).statusCode).toBe(200);
    // Setelah dihapus, namanya bisa dibuat lagi pada rentang yang kosong.
    const redo = await call('POST', `/v1/academic-years/${year.id}/semesters`, opCookie, {
      name: 'Ganjil',
      startsOn: '2030-07-15',
      endsOn: '2030-12-20',
    });
    expect(redo.statusCode).toBe(201);
    const edit = await call('PUT', `/v1/semesters/${redo.json().id}`, opCookie, {
      name: 'Ganjil',
      startsOn: '2030-07-15',
      endsOn: '2030-12-31',
    });
    expect(edit.json().endsOn).toBe('2030-12-31');

    // Pulihkan tahun aktif agar tes lain tidak terpengaruh.
    await call('PUT', `/v1/academic-years/${yearId}/activate`, opCookie);
  });

  it('menolak rentang di luar tahun ajaran, tumpang tindih, urutan terbalik, dan lintas sekolah', async () => {
    const year = (
      await call('POST', '/v1/academic-years', opCookie, {
        name: '2031/2032',
        startsOn: '2031-07-14',
        endsOn: '2032-06-30',
      })
    ).json();
    const make = (b: object) => call('POST', `/v1/academic-years/${year.id}/semesters`, opCookie, b);
    expect((await make({ name: 'A', startsOn: '2031-06-01', endsOn: '2031-12-01' })).json().error.code).toBe(
      'invalid_period',
    );
    expect((await make({ name: 'A', startsOn: '2031-12-01', endsOn: '2031-08-01' })).statusCode).toBe(400);
    expect((await make({ name: 'A', startsOn: '2031-07-14', endsOn: '2031-12-20' })).statusCode).toBe(201);
    const overlap = await make({ name: 'B', startsOn: '2031-12-20', endsOn: '2032-06-30' });
    expect(overlap.statusCode).toBe(400);
    expect(overlap.json().error.message).toContain('"A"');
    expect((await make({ name: 'A', startsOn: '2032-01-01', endsOn: '2032-06-30' })).statusCode).toBe(409);

    expect(
      (
        await call('POST', `/v1/academic-years/${year.id}/semesters`, teacherCookie, {
          name: 'C',
          startsOn: '2032-01-01',
          endsOn: '2032-02-01',
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await call(
          'POST',
          `/v1/academic-years/${year.id}/semesters`,
          otherCookie,
          { name: 'C', startsOn: '2032-01-01', endsOn: '2032-02-01' },
          otherSchoolId,
        )
      ).statusCode,
    ).toBe(404);
    expect((await call('GET', '/v1/semesters', otherCookie, undefined, otherSchoolId)).json()).toEqual([]);
  });
});

describe('kalender akademik', () => {
  it('acara dan hari efektif', async () => {
    const year = (
      await call('POST', '/v1/academic-years', opCookie, {
        name: '2040/2041',
        startsOn: '2040-07-16',
        endsOn: '2040-07-29',
      })
    ).json();
    const add = (b: object) => call('POST', `/v1/academic-years/${year.id}/events`, opCookie, b);
    // 2040-07-16 Senin … 2040-07-29 Minggu: 14 hari, 10 hari kerja.
    const base = (await call('GET', `/v1/academic-years/${year.id}/calendar`, opCookie)).json();
    expect(base.days).toEqual({ total: 14, workdays: 10, nonEffective: 0, effective: 10 });

    const libur = await add({
      type: 'holiday',
      title: 'Libur, uji; coba',
      startsOn: '2040-07-17',
      endsOn: '2040-07-18',
    });
    expect(libur.statusCode).toBe(201);
    expect(
      (await add({ type: 'break', title: 'Jeda', startsOn: '2040-07-18', endsOn: '2040-07-19' })).statusCode,
    ).toBe(201);
    // Ujian dan kegiatan tidak mengurangi hari efektif.
    expect(
      (await add({ type: 'exam', title: 'Ujian', startsOn: '2040-07-23', endsOn: '2040-07-25' })).statusCode,
    ).toBe(201);

    const cal = (await call('GET', `/v1/academic-years/${year.id}/calendar`, opCookie)).json();
    expect(cal.events.map((e: { title: string }) => e.title)).toEqual(['Libur, uji; coba', 'Jeda', 'Ujian']);
    expect(cal.days).toEqual({ total: 14, workdays: 10, nonEffective: 3, effective: 7 });
    expect(
      (await call('GET', `/v1/academic-years/${year.id}/calendar?daysPerWeek=6`, opCookie)).json().days
        .workdays,
    ).toBe(12);

    const edit = await call('PUT', `/v1/events/${libur.json().id}`, opCookie, {
      type: 'holiday',
      title: 'Libur nasional',
      startsOn: '2040-07-17',
      endsOn: '2040-07-17',
    });
    expect(edit.json()).toMatchObject({ title: 'Libur nasional', endsOn: '2040-07-17' });
    expect((await call('DELETE', `/v1/events/${libur.json().id}`, opCookie)).statusCode).toBe(200);
    expect((await call('DELETE', `/v1/events/${libur.json().id}`, opCookie)).statusCode).toBe(404);
    await call('PUT', `/v1/academic-years/${yearId}/activate`, opCookie);
  });

  it('aturan: rentang, cakupan, izin, dan isolasi', async () => {
    const year = (
      await call('POST', '/v1/academic-years', opCookie, {
        name: '2041/2042',
        startsOn: '2041-07-15',
        endsOn: '2042-06-30',
      })
    ).json();
    const add = (b: object, cookie = opCookie, sid = schoolId) =>
      call('POST', `/v1/academic-years/${year.id}/events`, cookie, b, sid);
    const ev = { type: 'activity', title: 'Kegiatan', startsOn: '2041-08-17', endsOn: '2041-08-17' };
    expect((await add({ ...ev, startsOn: '2041-06-01' })).json().error.code).toBe('invalid_event');
    expect((await add({ ...ev, startsOn: '2041-09-01', endsOn: '2041-08-01' })).statusCode).toBe(400);
    expect((await add({ ...ev, type: 'holiday', scope: 'class', classId: null })).statusCode).toBe(400);
    expect((await add({ ...ev, scope: 'class' })).statusCode).toBe(400);
    expect((await add({ ...ev, scope: 'class', classId: yearId })).statusCode).toBe(400);

    const kelas = (
      await call('POST', '/v1/classes', opCookie, { academicYearId: year.id, name: 'Kal 7A', level: '7' })
    ).json();
    expect((await add({ ...ev, type: 'exam', scope: 'class', classId: kelas.id })).statusCode).toBe(201);
    // Acara kelas tidak mengurangi hari efektif sekolah.
    const days = (await call('GET', `/v1/academic-years/${year.id}/calendar`, opCookie)).json().days;
    expect(days.nonEffective).toBe(0);

    expect((await add(ev, teacherCookie)).statusCode).toBe(403);
    expect((await add(ev, otherCookie, otherSchoolId)).statusCode).toBe(404);
    expect(
      (await call('GET', `/v1/academic-years/${year.id}/calendar`, otherCookie, undefined, otherSchoolId))
        .statusCode,
    ).toBe(404);
    await call('PUT', `/v1/academic-years/${yearId}/activate`, opCookie);
  });
});

describe('data diri guru dan wali: NIK, kontak, privasi', () => {
  const nikA = '3201999900000001';
  const nikB = '3201999900000002';

  it('guru menyimpan NIK (spasi/titik dibuang), kontak, dan data diri; NIK ganda 409 nik_taken', async () => {
    const res = await call('POST', '/v1/teachers', opCookie, {
      name: 'Guru Lengkap',
      nik: '3201 9999.0000 0001',
      phone: '0812-1111-2222',
      email: 'Guru.Lengkap@Example.test',
      gender: 'P',
      birthPlace: 'Bogor',
      birthDate: '1990-05-17',
      address: 'Jl. Pendidikan 5',
      religion: 'islam',
      education: 'S1 Pendidikan Matematika',
    });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({
      nik: nikA,
      nikMasked: '************0001',
      phone: '6281211112222',
      email: 'guru.lengkap@example.test',
      gender: 'P',
      birthDate: '1990-05-17',
      education: 'S1 Pendidikan Matematika',
    });

    const dup = await call('POST', '/v1/teachers', opCookie, { name: 'Guru Kembar NIK', nik: nikA });
    expect(dup.statusCode).toBe(409);
    expect(dup.json().error.code).toBe('nik_taken');

    // NIK yang sama di sekolah lain boleh.
    const other = await call(
      'POST',
      '/v1/teachers',
      otherCookie,
      { name: 'Guru Sekolah Lain', nik: nikA },
      otherSchoolId,
    );
    expect(other.statusCode).toBe(201);

    // Format salah.
    for (const bad of [{ nik: '123' }, { phone: 'abc' }, { email: 'x' }, { gender: 'X' }]) {
      const r = await call('POST', '/v1/teachers', opCookie, { name: 'Guru Salah', ...bad });
      expect(r.statusCode, JSON.stringify(bad)).toBe(400);
    }

    // NIK guru lain ditolak saat mengubah.
    const second = await call('POST', '/v1/teachers', opCookie, { name: 'Guru Dua', nik: nikB });
    const clash = await call('PUT', `/v1/teachers/${second.json().id}`, opCookie, {
      name: 'Guru Dua',
      nik: nikA,
    });
    expect(clash.statusCode).toBe(409);
    expect(clash.json().error.code).toBe('nik_taken');
  });

  it('NIK guru utuh hanya untuk teacher:manage; kepala sekolah hanya melihat bentuk tersamar', async () => {
    const principal = await member_('kepsek-nik', schoolId, ['principal']);
    const list = await call('GET', '/v1/teachers?q=Guru Lengkap', principal);
    expect(list.statusCode).toBe(200);
    expect(list.json()[0]).toMatchObject({ nik: null, nikMasked: '************0001' });
    expect(list.body).not.toContain(nikA);
    const full = await call('GET', '/v1/teachers?q=Guru Lengkap', opCookie);
    expect(full.json()[0]).toMatchObject({ nik: nikA, nikMasked: '************0001' });
  });

  it('wali menyimpan NIK, alamat, pekerjaan; NIK ganda 409; pembaca hanya melihat tersamar', async () => {
    const s = await call('POST', '/v1/students', opCookie, { name: 'Siswa Wali NIK', gender: 'L' });
    const sid = s.json().id;
    const created = await call('POST', `/v1/students/${sid}/guardians`, opCookie, {
      name: 'Ayah Lengkap',
      phone: '0813-0000-1111',
      nik: '3201 9999 0000 0101',
      address: 'Jl. Orang Tua 9',
      occupation: 'Petani',
      relation: 'father',
    });
    expect(created.statusCode).toBe(201);
    expect(created.json()[0]).toMatchObject({
      nik: '3201999900000101',
      nikMasked: '************0101',
      address: 'Jl. Orang Tua 9',
      occupation: 'Petani',
    });

    const s2 = await call('POST', '/v1/students', opCookie, { name: 'Siswa Wali NIK Dua', gender: 'P' });
    const dup = await call('POST', `/v1/students/${s2.json().id}/guardians`, opCookie, {
      name: 'Wali Ganda',
      nik: '3201999900000101',
      relation: 'mother',
    });
    expect(dup.statusCode).toBe(409);
    expect(dup.json().error.code).toBe('nik_taken');

    const asTeacher = await call('GET', `/v1/students/${sid}/guardians`, teacherCookie);
    expect(asTeacher.json()[0]).toMatchObject({ nik: null, nikMasked: '************0101' });
    expect(asTeacher.body).not.toContain('3201999900000101');

    const gid = created.json()[0].guardianId;
    const put = await call('PUT', `/v1/guardians/${gid}`, opCookie, {
      name: 'Ayah Lengkap',
      phone: '',
      email: '',
      nik: '3201999900000101',
      address: null,
      occupation: 'Wiraswasta',
    });
    expect(put.statusCode).toBe(200);
    expect(put.json()).toMatchObject({ nik: '3201999900000101', occupation: 'Wiraswasta', address: null });
  });

  it('daftar siswa: NIK utuh bagi pengelola, tersamar bagi pembaca, saringan missingNik', async () => {
    const withNik = await call('POST', '/v1/students', opCookie, {
      name: 'Siswa Ber-NIK',
      gender: 'L',
      nik: '3201999900000201',
    });
    expect(withNik.statusCode).toBe(201);
    const dup = await call('POST', '/v1/students', opCookie, {
      name: 'Siswa NIK Kembar',
      gender: 'L',
      nik: '3201999900000201',
    });
    expect(dup.json().error.code).toBe('nik_taken');
    const asTeacher = await call('GET', '/v1/students?q=Siswa Ber-NIK', teacherCookie);
    expect(asTeacher.json().items[0]).toMatchObject({ nik: null, nikMasked: '************0201' });
    const asOp = await call('GET', '/v1/students?q=Siswa Ber-NIK', opCookie);
    expect(asOp.json().items[0]).toMatchObject({ nik: '3201999900000201' });
    const missing = await call('GET', '/v1/students?missingNik=true&limit=100', opCookie);
    expect(missing.statusCode).toBe(200);
    expect(missing.json().items.every((s: { nikMasked: string | null }) => s.nikMasked === null)).toBe(true);
    expect(missing.json().missingNikTotal).toBe(missing.json().total);
  });

  it('impor guru: NIK, kontak, dan data diri dengan galat per sel', async () => {
    const r = (row: number, over: Record<string, string> = {}) => ({ row, name: `Impor ${row}`, ...over });
    const good = await call('POST', '/v1/teachers/import', opCookie, {
      dryRun: false,
      rows: [
        r(2, {
          nik: '3201999900000301',
          gender: 'Perempuan',
          phone: '0812 3333 4444',
          email: 'IMPOR@example.test',
          birthPlace: 'Garut',
          birthDate: '1988-01-02',
          address: 'Jl. Impor',
          religion: 'Kristen',
          education: 'S2',
        }),
      ],
    });
    expect(good.json()).toMatchObject({ imported: 1, errors: [] });
    const found = await call('GET', '/v1/teachers?q=Impor 2', opCookie);
    expect(found.json()[0]).toMatchObject({
      nik: '3201999900000301',
      gender: 'P',
      phone: '6281233334444',
      email: 'impor@example.test',
      religion: 'christian',
    });
    const bad = await call('POST', '/v1/teachers/import', opCookie, {
      dryRun: true,
      rows: [
        r(2, { nik: '3201999900000301' }),
        r(3, { nik: '12' }),
        r(4, { gender: 'Q' }),
        r(5, { phone: 'abc' }),
        r(6, { email: 'x' }),
        r(7, { birthDate: '2020-13-45' }),
        r(8, { religion: 'Pagan' }),
        r(9, { nik: '3201999900000302' }),
        r(10, { nik: '3201999900000302' }),
      ],
    });
    const field = (n: number) =>
      bad
        .json()
        .errors.filter((e: { row: number }) => e.row === n)
        .map((e: { field: string }) => e.field);
    expect([2, 3, 4, 5, 6, 7, 8, 9, 10].map(field)).toEqual([
      ['nik'],
      ['nik'],
      ['gender'],
      ['phone'],
      ['email'],
      ['birthDate'],
      ['religion'],
      [],
      ['nik'],
    ]);
  });
});
