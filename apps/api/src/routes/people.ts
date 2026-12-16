import {
  academicYear,
  and,
  asc,
  classRoom,
  enrollment,
  eq,
  ilike,
  isNull,
  member,
  or,
  student,
  type Tx,
  teacher,
  withTenant,
} from '@edusync/db';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { todayInSchool } from '../attendance-lib';
import { errorSchema, HttpError } from '../http-error';
import { requirePermission, requireTenant, type TenantContext } from '../identity/guards';
import {
  nikConflictAs409,
  nikField,
  nikOut,
  nikView,
  nuptkField,
  nuptkOut,
  nuptkView,
} from '../person-fields';
import { assertEnrollmentMoveAllowed, recordEnrollmentChange } from '../student-mobility-lib';
import { normalizePhone } from './guardians';
import {
  audit,
  guarded,
  idParams,
  isForeignKeyViolation,
  isUniqueViolation,
  ok,
  schoolHeader,
} from './helpers';

const personName = z.string().trim().min(1).max(120);
const optionalId = z
  .string()
  .trim()
  .max(30)
  .regex(/^[A-Za-z0-9./-]*$/, 'Hanya huruf, angka, titik, garis miring, dan tanda hubung.')
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .default(null);

export const RELIGIONS = [
  'islam',
  'christian',
  'catholic',
  'hindu',
  'buddhist',
  'confucian',
  'other',
] as const;

/** Isian opsional: string kosong menjadi null. Dipakai bersama oleh impor Excel. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .default(null);

/** Telepon opsional dinormalkan ke digit berawalan 62. */
export const phoneBody = z
  .string()
  .max(30)
  .nullable()
  .default(null)
  .transform((v, ctx) => {
    const phone = normalizePhone(v ?? '');
    if (phone === undefined) {
      ctx.addIssue({ code: 'custom', message: 'Nomor telepon tidak valid.' });
      return z.NEVER;
    }
    return phone;
  });
export const emailBody = z
  .union([z.literal(''), z.email().max(254)])
  .nullable()
  .default(null)
  .transform((v) => (v ? v.toLowerCase() : null));

const teacherSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  titlePrefix: z.string().nullable(),
  titleSuffix: z.string().nullable(),
  fullName: z.string().describe('Nama bergelar: gelar depan, nama, lalu ", " dan gelar belakang.'),
  nip: z.string().nullable(),
  status: z.enum(['active', 'inactive']),
  memberId: z.uuid().nullable(),
  ...nikOut,
  ...nuptkOut,
  phone: z.string().nullable(),
  email: z.string().nullable(),
  gender: z.enum(['L', 'P']).nullable(),
  birthPlace: z.string().nullable(),
  birthDate: z.iso.date().nullable(),
  address: z.string().nullable(),
  religion: z.enum(RELIGIONS).nullable(),
  education: z.string().nullable(),
});
const teacherBody = z.object({
  name: personName,
  titlePrefix: optionalText(40).describe('Gelar depan, mis. "Dr." atau "Drs. H.".'),
  titleSuffix: optionalText(80).describe('Gelar belakang, mis. "S.Pd., M.Pd.".'),
  nip: optionalId,
  status: z.enum(['active', 'inactive']).default('active'),
  nik: nikField,
  nuptk: nuptkField.describe(
    'NUPTK 16 angka, opsional (guru honorer sering belum punya; tidak pernah menghalangi penyimpanan). ' +
      'Spasi, titik, dan strip dibuang. Unik per sekolah bila terisi (409 `nuptk_taken`).',
  ),
  phone: phoneBody,
  email: emailBody,
  gender: z.enum(['L', 'P']).nullable().default(null),
  birthPlace: optionalText(80),
  birthDate: z.iso.date().nullable().default(null),
  address: optionalText(300),
  religion: z.enum(RELIGIONS).nullable().default(null),
  education: optionalText(120),
});

/** Isian yang boleh diubah guru sendiri: semua kecuali NIP dan status (diatur pengelola). */
const teacherSelfBody = teacherBody.omit({ nip: true, status: true });

function teacherOut(canManage: boolean, t: typeof teacher.$inferSelect) {
  return {
    id: t.id,
    name: t.name,
    titlePrefix: t.titlePrefix,
    titleSuffix: t.titleSuffix,
    fullName: t.fullName,
    nip: t.nip,
    status: t.status,
    memberId: t.memberId,
    ...nikView(canManage, t.nik),
    ...nuptkView(canManage, t.nuptk),
    phone: t.phone,
    email: t.email,
    gender: t.gender,
    birthPlace: t.birthPlace,
    birthDate: t.birthDate,
    address: t.address,
    religion: t.religion,
    education: t.education,
  };
}

const STUDENT_STATUS = ['active', 'graduated', 'transferred', 'dropped'] as const;

const studentProfile = {
  birthPlace: optionalText(80),
  familyStatus: optionalText(40).describe('Status dalam keluarga, teks bebas (mis. "Anak kandung").'),
  childOrder: z.number().int().min(1).max(30).nullable().default(null).describe('Anak ke- (1-30).'),
  previousSchool: optionalText(120).describe('Sekolah asal.'),
  admittedClass: optionalText(40).describe('Diterima di kelas (mis. "VII").'),
  admittedOn: z.iso.date().nullable().default(null).describe('Diterima pada tanggal (TTTT-BB-HH).'),
  nik: nikField,
  religion: z.enum(RELIGIONS).nullable().default(null),
  address: optionalText(300),
  phone: phoneBody,
  email: emailBody,
};
const studentProfileOut = {
  birthPlace: z.string().nullable(),
  familyStatus: z.string().nullable(),
  childOrder: z.number().int().nullable(),
  previousSchool: z.string().nullable(),
  admittedClass: z.string().nullable(),
  admittedOn: z.iso.date().nullable(),
  ...nikOut,
  religion: z.enum(RELIGIONS).nullable(),
  address: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
};
export const studentSchema = z.object({
  ...studentProfileOut,
  id: z.uuid(),
  name: z.string(),
  nis: z.string().nullable(),
  nisn: z.string().nullable(),
  gender: z.enum(['L', 'P']),
  birthDate: z.iso.date().nullable(),
  status: z.enum(STUDENT_STATUS),
  classId: z.uuid().nullable().describe('Kelas pada tahun ajaran aktif'),
  className: z.string().nullable(),
});
export const studentBody = z.object({
  name: personName,
  nis: optionalId,
  nisn: optionalId,
  gender: z.enum(['L', 'P']),
  birthDate: z.iso.date().nullable().default(null),
  status: z.enum(STUDENT_STATUS).default('active'),
  ...studentProfile,
});

/** Satu anggota hanya untuk satu guru (unique teacher_member_uq). */
async function accountTaken<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new HttpError(409, 'account_taken', 'Akun itu sudah ditautkan ke guru lain.');
    }
    throw error;
  }
}

const notFound = (what: string) => new HttpError(404, 'not_found', `${what} tidak ditemukan.`);

/** Kelas siswa pada tahun ajaran aktif (bila ada). */
async function currentClasses(tx: Tx, studentIds: string[]) {
  if (studentIds.length === 0) return new Map<string, { classId: string; className: string }>();
  const rows = await tx
    .select({ studentId: enrollment.studentId, classId: classRoom.id, className: classRoom.name })
    .from(enrollment)
    .innerJoin(
      academicYear,
      and(eq(academicYear.id, enrollment.academicYearId), eq(academicYear.isActive, true)),
    )
    .innerJoin(classRoom, eq(classRoom.id, enrollment.classId));
  return new Map(rows.map((r) => [r.studentId, { classId: r.classId, className: r.className }]));
}

/**
 * Tempatkan siswa di kelas (pada tahun ajaran kelas itu) atau cabut dari kelas tahun ajaran aktif. Memindahkan siswa yang sudah
 * punya enrollment tahun itu mencatat riwayat (`enrollment_change`; penempatan pertama bukan perpindahan) dan ditolak 409
 * `report_final` bila rapornya final pada semester tahun itu yang memuat hari ini atau tanggal efektif (rapor final tidak boleh
 * berubah rosternya). Sekolah tanpa rapor final tidak melihat perbedaan selain riwayat.
 */
export async function placeStudent(
  tx: Tx,
  ctx: TenantContext,
  studentId: string,
  classId: string | null,
  opts: { effectiveOn?: string | undefined; reason?: string | null | undefined } = {},
) {
  const effectiveOn = opts.effectiveOn ?? todayInSchool();
  if (classId === null) {
    const [active] = await tx
      .select({ id: academicYear.id })
      .from(academicYear)
      .where(eq(academicYear.isActive, true));
    if (!active) return;
    const [current] = await tx
      .select({ classId: enrollment.classId })
      .from(enrollment)
      .where(and(eq(enrollment.studentId, studentId), eq(enrollment.academicYearId, active.id)));
    if (!current) return;
    await assertEnrollmentMoveAllowed(tx, {
      studentId,
      academicYearId: active.id,
      classIds: [current.classId],
      dates: [todayInSchool(), effectiveOn],
    });
    await tx
      .delete(enrollment)
      .where(and(eq(enrollment.studentId, studentId), eq(enrollment.academicYearId, active.id)));
    await recordEnrollmentChange(tx, ctx, {
      studentId,
      academicYearId: active.id,
      fromClassId: current.classId,
      toClassId: null,
      effectiveOn,
      reason: opts.reason,
    });
    return;
  }
  const [c] = await tx
    .select({ academicYearId: classRoom.academicYearId })
    .from(classRoom)
    .where(eq(classRoom.id, classId));
  if (!c) throw new HttpError(400, 'invalid_reference', 'Kelas tidak ditemukan.');
  const [current] = await tx
    .select({ classId: enrollment.classId })
    .from(enrollment)
    .where(and(eq(enrollment.studentId, studentId), eq(enrollment.academicYearId, c.academicYearId)));
  if (current && current.classId === classId) return;
  if (current) {
    await assertEnrollmentMoveAllowed(tx, {
      studentId,
      academicYearId: c.academicYearId,
      classIds: [current.classId, classId],
      dates: [todayInSchool(), effectiveOn],
    });
  }
  await tx
    .insert(enrollment)
    .values({ schoolId: ctx.schoolId, studentId, classId, academicYearId: c.academicYearId })
    .onConflictDoUpdate({ target: [enrollment.studentId, enrollment.academicYearId], set: { classId } });
  if (current) {
    await recordEnrollmentChange(tx, ctx, {
      studentId,
      academicYearId: c.academicYearId,
      fromClassId: current.classId,
      toClassId: classId,
      effectiveOn,
      reason: opts.reason,
    });
  }
}

export async function studentRow(tx: Tx, id: string, canManage: boolean) {
  const [s] = await tx
    .select()
    .from(student)
    .where(and(eq(student.id, id), isNull(student.deletedAt)));
  if (!s) throw notFound('Murid');
  const current = (await currentClasses(tx, [s.id])).get(s.id);
  return {
    id: s.id,
    name: s.name,
    nis: s.nis,
    nisn: s.nisn,
    gender: s.gender,
    birthDate: s.birthDate,
    birthPlace: s.birthPlace,
    familyStatus: s.familyStatus,
    childOrder: s.childOrder,
    previousSchool: s.previousSchool,
    admittedClass: s.admittedClass,
    admittedOn: s.admittedOn,
    ...nikView(canManage, s.nik),
    religion: s.religion,
    address: s.address,
    phone: s.phone,
    email: s.email,
    status: s.status,
    classId: current?.classId ?? null,
    className: current?.className ?? null,
  };
}

/** Guru dan siswa. */
export async function peopleRoutes(instance: FastifyInstance) {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const tenant = <T>(
    request: { ctx?: TenantContext; server: FastifyInstance },
    fn: (tx: Tx) => Promise<T>,
  ) => {
    const ctx = request.ctx as TenantContext;
    return withTenant(request.server.tenantDb, [ctx.schoolId], fn);
  };

  /* ---------- Guru ---------- */

  app.get(
    '/v1/teachers',
    {
      onRequest: [requirePermission('teacher:read')],
      schema: {
        tags: ['People'],
        summary: 'Daftar guru',
        description:
          'Izin: `teacher:read`. `q` mencari pada nama atau NIP. NIK dan NUPTK utuh hanya dikembalikan bagi pemegang ' +
          '`teacher:manage`; yang lain hanya menerima `nikMasked` / `nuptkMasked` (empat digit terakhir).',
        headers: schoolHeader,
        querystring: z.object({ q: z.string().trim().max(80).optional() }),
        response: { 200: z.array(teacherSchema), ...guarded },
      },
    },
    async (request) => {
      const q = request.query.q;
      const canManage = (request.ctx as TenantContext).permissions.has('teacher:manage');
      const rows = await tenant(request, (tx) =>
        tx
          .select()
          .from(teacher)
          .where(q ? or(ilike(teacher.name, `%${q}%`), ilike(teacher.nip, `%${q}%`)) : undefined)
          .orderBy(asc(teacher.name)),
      );
      return rows.map((r) => teacherOut(canManage, r));
    },
  );

  app.post(
    '/v1/teachers',
    {
      onRequest: [requirePermission('teacher:manage')],
      schema: {
        tags: ['People'],
        summary: 'Tambah guru',
        description:
          'Izin: `teacher:manage`. NIP, NIK, dan NUPTK (bila diisi) harus unik di sekolah; NIK bentrok menghasilkan ' +
          '409 `nik_taken`, NUPTK bentrok 409 `nuptk_taken`. NUPTK 16 digit bersifat opsional (guru honorer sering ' +
          'belum punya) dan tidak pernah menghalangi penyimpanan. NIK 16 digit, telepon dinormalkan ke digit berawalan 62, email, jenis kelamin (L/P), tempat ' +
          'dan tanggal lahir, alamat, agama, dan pendidikan terakhir opsional. NIK, telepon, dan email dipakai untuk ' +
          'masuk dan pemulihan akun.',
        headers: schoolHeader,
        body: teacherBody,
        response: { 201: teacherSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request, reply) => {
      const ctx = request.ctx as TenantContext;
      const row = await nikConflictAs409('NIP itu sudah dipakai guru lain.', () =>
        tenant(request, async (tx) => {
          const [r] = await tx
            .insert(teacher)
            .values({ schoolId: ctx.schoolId, ...request.body })
            .returning();
          await audit(tx, ctx, 'teacher.create', 'teacher', r!.id, { name: r!.name });
          return r!;
        }),
      );
      return reply.code(201).send(teacherOut(true, row));
    },
  );

  app.put(
    '/v1/teachers/:id',
    {
      onRequest: [requirePermission('teacher:manage')],
      schema: {
        tags: ['People'],
        summary: 'Ubah guru',
        description: 'Izin: `teacher:manage`.',
        headers: schoolHeader,
        params: idParams,
        body: teacherBody,
        response: { 200: teacherSchema, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const row = await nikConflictAs409('NIP itu sudah dipakai guru lain.', () =>
        tenant(request, async (tx) => {
          const [r] = await tx
            .update(teacher)
            .set(request.body)
            .where(eq(teacher.id, request.params.id))
            .returning();
          if (!r) throw notFound('Guru');
          await audit(tx, ctx, 'teacher.update', 'teacher', r.id, { name: r.name, status: r.status });
          return r;
        }),
      );
      return teacherOut(true, row);
    },
  );

  app.get(
    '/v1/me/teacher',
    {
      onRequest: [requireTenant],
      schema: {
        tags: ['People'],
        summary: 'Data guru milik akun yang sedang masuk',
        description:
          'Izin: cukup anggota sekolah; hanya membaca data guru yang tertaut ke akun ini di sekolah ini, jadi NIK dan ' +
          'NUPTK dikirim utuh. 404 `not_found` bila akun ini tidak tertaut ke data guru.',
        headers: schoolHeader,
        response: { 200: teacherSchema, 404: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const [r] = await tenant(request, (tx) =>
        tx.select().from(teacher).where(eq(teacher.memberId, ctx.memberId)),
      );
      if (!r) throw notFound('Guru');
      return teacherOut(true, r);
    },
  );

  app.put(
    '/v1/me/teacher',
    {
      onRequest: [requireTenant],
      schema: {
        tags: ['People'],
        summary: 'Ubah data guru milik sendiri',
        description:
          'Izin: cukup anggota sekolah; hanya mengubah data guru yang tertaut ke akun ini. Isian sama dengan ubah guru ' +
          'kecuali NIP dan status, yang tetap diatur pengelola. NIK atau NUPTK yang sudah dipakai guru lain menghasilkan ' +
          '409 `nik_taken` / `nuptk_taken`. 404 `not_found` bila akun ini tidak tertaut ke data guru. Dicatat di riwayat ' +
          'aktivitas sebagai `teacher.self_update`.',
        headers: schoolHeader,
        body: teacherSelfBody,
        response: { 200: teacherSchema, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const row = await nikConflictAs409(null, () =>
        tenant(request, async (tx) => {
          const [r] = await tx
            .update(teacher)
            .set(request.body)
            .where(eq(teacher.memberId, ctx.memberId))
            .returning();
          if (!r) throw notFound('Guru');
          await audit(tx, ctx, 'teacher.self_update', 'teacher', r.id, { name: r.name });
          return r;
        }),
      );
      return teacherOut(true, row);
    },
  );

  app.put(
    '/v1/teachers/:id/account',
    {
      onRequest: [requirePermission('teacher:manage'), requirePermission('member:manage')],
      schema: {
        tags: ['People'],
        summary: 'Tautkan atau lepas akun guru',
        description:
          'Izin: `teacher:manage` dan `member:manage`. `memberId` adalah anggota aktif sekolah ini; `null` melepas ' +
          'tautan. Satu anggota hanya untuk satu guru. Tautan inilah yang membuat sistem tahu guru mana yang sedang masuk.',
        headers: schoolHeader,
        params: idParams,
        body: z.object({ memberId: z.uuid().nullable() }),
        response: { 200: teacherSchema, 400: errorSchema, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { memberId } = request.body;
      const row = await accountTaken(() =>
        tenant(request, async (tx) => {
          if (memberId) {
            const [m] = await tx
              .select({ status: member.status })
              .from(member)
              .where(eq(member.id, memberId));
            if (m?.status !== 'active') {
              throw new HttpError(400, 'invalid_member', 'Akun harus anggota aktif sekolah ini.');
            }
          }
          const [r] = await tx
            .update(teacher)
            .set({ memberId })
            .where(eq(teacher.id, request.params.id))
            .returning();
          if (!r) throw notFound('Guru');
          await audit(
            tx,
            ctx,
            memberId ? 'teacher.link_account' : 'teacher.unlink_account',
            'teacher',
            r.id,
            {
              name: r.name,
              memberId,
            },
          );
          return r;
        }),
      );
      return teacherOut(true, row);
    },
  );

  app.delete(
    '/v1/teachers/:id',
    {
      onRequest: [requirePermission('teacher:manage')],
      schema: {
        tags: ['People'],
        summary: 'Hapus guru',
        description:
          'Izin: `teacher:manage`. Ditolak bila guru masih mengampu mata pelajaran; nonaktifkan saja (status `inactive`).',
        headers: schoolHeader,
        params: idParams,
        response: { 200: ok, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      try {
        await tenant(request, async (tx) => {
          const rows = await tx
            .delete(teacher)
            .where(eq(teacher.id, request.params.id))
            .returning({ id: teacher.id });
          if (rows.length === 0) throw notFound('Guru');
          await audit(tx, ctx, 'teacher.delete', 'teacher', request.params.id);
        });
      } catch (error) {
        if (isForeignKeyViolation(error)) {
          throw new HttpError(
            409,
            'in_use',
            'Guru masih mengampu mata pelajaran. Lepaskan atau nonaktifkan saja.',
          );
        }
        throw error;
      }
      return { ok: true as const };
    },
  );

  /* ---------- Siswa ---------- */

  app.get(
    '/v1/students',
    {
      onRequest: [requirePermission('student:read')],
      schema: {
        tags: ['People'],
        summary: 'Daftar murid',
        description:
          'Izin: `student:read`. `q` mencari pada nama, NIS, atau NISN. `classId` menyaring menurut kelas pada tahun ' +
          'ajaran aktif. `missingNik=true` hanya menampilkan murid tanpa NIK. Murid yang dihapus tidak ditampilkan. ' +
          'NIK utuh hanya untuk pemegang `student:manage`; yang lain menerima `nikMasked`.',
        headers: schoolHeader,
        querystring: z.object({
          q: z.string().trim().max(80).optional(),
          classId: z.uuid().optional(),
          status: z.enum(STUDENT_STATUS).optional(),
          missingNik: z
            .enum(['true', 'false'])
            .transform((v) => v === 'true')
            .optional()
            .describe('true: hanya murid yang NIK-nya belum diisi'),
          limit: z.coerce.number().int().min(1).max(100).default(50),
          offset: z.coerce.number().int().min(0).default(0),
        }),
        response: {
          200: z.object({
            items: z.array(studentSchema),
            total: z.number().int(),
            missingNikTotal: z
              .number()
              .int()
              .describe('Jumlah murid (dengan saringan lain yang sama) yang NIK-nya belum diisi'),
          }),
          ...guarded,
        },
      },
    },
    async (request) => {
      const { q, classId, status, missingNik, limit, offset } = request.query;
      const canManage = (request.ctx as TenantContext).permissions.has('student:manage');
      return tenant(request, async (tx) => {
        const classIds = classId
          ? new Set(
              (
                await tx
                  .select({ studentId: enrollment.studentId })
                  .from(enrollment)
                  .innerJoin(
                    academicYear,
                    and(eq(academicYear.id, enrollment.academicYearId), eq(academicYear.isActive, true)),
                  )
                  .where(eq(enrollment.classId, classId))
              ).map((r) => r.studentId),
            )
          : null;
        const where = and(
          isNull(student.deletedAt),
          status ? eq(student.status, status) : undefined,
          q
            ? or(ilike(student.name, `%${q}%`), ilike(student.nis, `%${q}%`), ilike(student.nisn, `%${q}%`))
            : undefined,
        );
        const all = await tx.select().from(student).where(where).orderBy(asc(student.name));
        const inClass = classIds ? all.filter((s) => classIds.has(s.id)) : all;
        const missingNikTotal = inClass.filter((s) => !s.nik).length;
        const filtered = missingNik ? inClass.filter((s) => !s.nik) : inClass;
        const page = filtered.slice(offset, offset + limit);
        const current = await currentClasses(
          tx,
          page.map((s) => s.id),
        );
        return {
          total: filtered.length,
          missingNikTotal,
          items: page.map((s) => ({
            id: s.id,
            name: s.name,
            nis: s.nis,
            nisn: s.nisn,
            gender: s.gender,
            birthDate: s.birthDate,
            birthPlace: s.birthPlace,
            familyStatus: s.familyStatus,
            childOrder: s.childOrder,
            previousSchool: s.previousSchool,
            admittedClass: s.admittedClass,
            admittedOn: s.admittedOn,
            ...nikView(canManage, s.nik),
            religion: s.religion,
            address: s.address,
            phone: s.phone,
            email: s.email,
            status: s.status,
            classId: current.get(s.id)?.classId ?? null,
            className: current.get(s.id)?.className ?? null,
          })),
        };
      });
    },
  );

  app.post(
    '/v1/students',
    {
      onRequest: [requirePermission('student:manage')],
      schema: {
        tags: ['People'],
        summary: 'Tambah murid',
        description:
          'Izin: `student:manage`. NIS, NISN, dan NIK (bila diisi) harus unik di sekolah; NIK bentrok menghasilkan 409 `nik_taken`. Data diri lain (tempat lahir, NIK 16 digit, ' +
          'agama, alamat, telepon/WA, email) opsional; telepon dinormalkan ke digit berawalan 62. `classId` opsional: murid langsung ' +
          'ditempatkan di kelas itu pada tahun ajaran kelasnya.',
        headers: schoolHeader,
        body: studentBody.extend({ classId: z.uuid().nullable().default(null) }),
        response: { 201: studentSchema, 400: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request, reply) => {
      const ctx = request.ctx as TenantContext;
      const { classId, ...fields } = request.body;
      const row = await nikConflictAs409('NIS atau NISN itu sudah dipakai murid lain.', () =>
        tenant(request, async (tx) => {
          const [r] = await tx
            .insert(student)
            .values({ schoolId: ctx.schoolId, ...fields })
            .returning();
          if (classId) await placeStudent(tx, ctx, r!.id, classId);
          await audit(tx, ctx, 'student.create', 'student', r!.id, { name: r!.name, classId });
          return studentRow(tx, r!.id, true);
        }),
      );
      return reply.code(201).send(row);
    },
  );

  app.get(
    '/v1/students/:id',
    {
      onRequest: [requirePermission('student:read')],
      schema: {
        tags: ['People'],
        summary: 'Detail murid',
        description: 'Izin: `student:read`.',
        headers: schoolHeader,
        params: idParams,
        response: { 200: studentSchema, 404: errorSchema, ...guarded },
      },
    },
    async (request) =>
      tenant(request, (tx) =>
        studentRow(tx, request.params.id, (request.ctx as TenantContext).permissions.has('student:manage')),
      ),
  );

  app.put(
    '/v1/students/:id',
    {
      onRequest: [requirePermission('student:manage')],
      schema: {
        tags: ['People'],
        summary: 'Ubah data murid',
        description:
          'Izin: `student:manage`. Status mengikuti siklus hidup murid (aktif, lulus, pindah, keluar). Perpindahan kelas ' +
          'lewat `PUT /v1/students/{id}/class`.',
        headers: schoolHeader,
        params: idParams,
        body: studentBody,
        response: { 200: studentSchema, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return nikConflictAs409('NIS atau NISN itu sudah dipakai murid lain.', () =>
        tenant(request, async (tx) => {
          const rows = await tx
            .update(student)
            .set(request.body)
            .where(and(eq(student.id, request.params.id), isNull(student.deletedAt)))
            .returning({ id: student.id });
          if (rows.length === 0) throw notFound('Murid');
          await audit(tx, ctx, 'student.update', 'student', request.params.id, {
            status: request.body.status,
          });
          return studentRow(tx, request.params.id, true);
        }),
      );
    },
  );

  app.put(
    '/v1/students/:id/class',
    {
      onRequest: [requirePermission('student:manage')],
      schema: {
        tags: ['People'],
        summary: 'Tempatkan atau pindahkan murid ke kelas',
        description:
          'Izin: `student:manage`. Murid duduk di satu kelas per tahun ajaran; menempatkan ulang pada tahun ajaran ' +
          'yang sama memindahkannya. `classId: null` mencabut dari kelas pada tahun ajaran aktif. Perpindahan nyata tercatat di ' +
          'riwayat rombel (`effectiveOn` dan `reason` opsional; lihat `GET /v1/students/{id}/academic-history`). Ditolak 409 ' +
          '`report_final` bila rapor murid atau kelas (lama atau baru) sudah final pada semester tahun itu yang memuat hari ini atau ' +
          '`effectiveOn`: buka kembali rapornya lebih dulu.',
        headers: schoolHeader,
        params: idParams,
        body: z.object({
          classId: z.uuid().nullable(),
          effectiveOn: z.iso
            .date()
            .optional()
            .describe(
              'Tanggal efektif perpindahan untuk riwayat rombel (bawaan hari ini menurut zona waktu sekolah).',
            ),
          reason: z
            .string()
            .trim()
            .max(500)
            .optional()
            .describe('Alasan perpindahan untuk riwayat rombel (maksimal 500).'),
        }),
        response: { 200: studentSchema, 400: errorSchema, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        await studentRow(tx, request.params.id, true);
        await placeStudent(tx, ctx, request.params.id, request.body.classId, {
          effectiveOn: request.body.effectiveOn,
          reason: request.body.reason,
        });
        await audit(tx, ctx, 'student.place', 'student', request.params.id, {
          classId: request.body.classId,
        });
        return studentRow(tx, request.params.id, true);
      });
    },
  );

  app.delete(
    '/v1/students/:id',
    {
      onRequest: [requirePermission('student:manage')],
      schema: {
        tags: ['People'],
        summary: 'Hapus murid',
        description:
          'Izin: `student:manage`. Murid disembunyikan (soft delete), riwayat enrollment tetap. Untuk murid yang lulus ' +
          'atau pindah, ubah statusnya, jangan dihapus.',
        headers: schoolHeader,
        params: idParams,
        response: { 200: ok, 404: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      await tenant(request, async (tx) => {
        const rows = await tx
          .update(student)
          .set({ deletedAt: new Date() })
          .where(and(eq(student.id, request.params.id), isNull(student.deletedAt)))
          .returning({ id: student.id });
        if (rows.length === 0) throw notFound('Murid');
        await audit(tx, ctx, 'student.delete', 'student', request.params.id);
      });
      return { ok: true as const };
    },
  );
}
