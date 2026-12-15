import {
  and,
  asc,
  calendarEvent,
  classRoom,
  desc,
  enrollment,
  eq,
  exam,
  examAttempt,
  examProctor,
  examRoom,
  examRoomAssignment,
  gte,
  inArray,
  lte,
  semester,
  sql,
  student,
  type Tx,
  teacher,
  withTenant,
} from '@edusync/db';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { todayInJakarta } from '../attendance-lib';
import { classesCovered, type ExamPeriod, type ExamSlot, examsOn, overlaps } from '../exam-period-lib';
import { errorSchema, HttpError } from '../http-error';
import { requireModule, requirePermission, type TenantContext } from '../identity/guards';
import { audit, conflictAs409, guarded, idParams, ok, schoolHeader } from './helpers';

const tag = ['Exams'];
const readGate = [requirePermission('exam:read'), requireModule('exams')];
const manageGate = [requirePermission('exam:manage'), requireModule('exams')];

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const hhmm = z.string().regex(HHMM, 'Jam harus HH:MM');
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal harus YYYY-MM-DD');
// shortcut: masa ujian dibatasi 120 hari agar GET sesi tetap murah; naikkan bila ada masa ujian yang lebih panjang.
const MAX_DAYS = 120;
const MAX_BULK = 200;

const placeKind = z
  .enum(['room', 'class'])
  .describe('`room` = ruang ujian, `class` = kelas (sekolah tanpa ruang)');
const examBrief = z.object({
  examId: z.uuid(),
  title: z.string(),
  subjectName: z.string(),
  label: z.string().nullable(),
  mode: z.enum(['cbt', 'paper', 'both']),
});
const proctorBody = z
  .object({
    eventId: z.uuid().describe('Masa ujian (acara kalender tipe `exam`)'),
    roomId: z.uuid().optional(),
    classId: z.uuid().optional(),
    date: dateStr,
    startsAt: hhmm,
    endsAt: hhmm,
    teacherId: z.uuid(),
  })
  .refine((b) => !!b.roomId !== !!b.classId, { message: 'Isi salah satu: roomId atau classId.' })
  .refine((b) => b.startsAt < b.endsAt, { message: 'Jam selesai harus setelah jam mulai.' });
type ProctorInput = z.infer<typeof proctorBody>;

const proctorSchema = z.object({
  id: z.uuid(),
  eventId: z.uuid(),
  placeKind,
  placeId: z.uuid(),
  placeName: z.string(),
  date: dateStr,
  startsAt: z.string(),
  endsAt: z.string(),
  teacherId: z.uuid(),
  teacherName: z.string(),
});

const sessionsSchema = z.object({
  event: z.object({
    id: z.uuid(),
    title: z.string(),
    startsOn: dateStr,
    endsOn: dateStr,
    examTypeId: z.uuid().nullable(),
  }),
  teachers: z.array(z.object({ id: z.uuid(), name: z.string() })).describe('Guru aktif yang bisa ditugaskan'),
  days: z.array(
    z.object({
      date: dateStr,
      sessions: z.array(
        z.object({
          startsAt: z.string(),
          endsAt: z.string(),
          exams: z.array(examBrief),
          places: z.array(
            z.object({
              kind: placeKind,
              id: z.uuid(),
              name: z.string(),
              studentCount: z.number().int(),
              proctors: z.array(z.object({ id: z.uuid(), teacherId: z.uuid(), teacherName: z.string() })),
            }),
          ),
        }),
      ),
    }),
  ),
});

const rosterRow = z.object({
  examId: z.uuid(),
  subjectName: z.string(),
  studentId: z.uuid(),
  name: z.string(),
  nis: z.string().describe('Kosong bila murid belum punya NIS'),
  className: z.string(),
  absent: z.boolean(),
  started: z.boolean().describe('CBT sudah dimulai siswa; tidak bisa ditandai absen'),
  submitted: z.boolean().describe('CBT sudah dikumpulkan'),
});
const rosterSchema = z.object({
  proctor: proctorSchema,
  exams: z.array(examBrief),
  rows: z.array(rosterRow),
});

const mineSchema = proctorSchema.extend({
  eventTitle: z.string(),
  exams: z.array(examBrief),
  studentCount: z.number().int(),
});

const invalidRef = (what: string) => new HttpError(400, 'invalid_reference', `${what} tidak ditemukan.`);

/** Tanggal YYYY-MM-DD dari `from` sampai `to` (inklusif). */
function datesBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (
    let d = new Date(`${from}T00:00:00Z`);
    d.toISOString().slice(0, 10) <= to;
    d.setUTCDate(d.getUTCDate() + 1)
  ) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

interface Participant {
  examId: string;
  subjectName: string;
  studentId: string;
  name: string;
  nis: string;
  classId: string;
  className: string;
  roomId: string | null;
}

/** Ujian siap pada tanggal itu yang termasuk masa ujian (jenis ujian cocok, kelas pesertanya tercakup). */
async function periodExams(
  tx: Tx,
  period: ExamPeriod,
  date: string,
): Promise<{ slots: ExamSlot[]; classIds: Set<string> }> {
  const [slots, covered] = await Promise.all([examsOn(tx, date), classesCovered(tx, period)]);
  const coveredSet = new Set(covered);
  const ids = slots.map((s) => s.examId);
  const meta = ids.length
    ? await tx.select({ id: exam.id, typeId: exam.examTypeId }).from(exam).where(inArray(exam.id, ids))
    : [];
  const typeOf = new Map(meta.map((m) => [m.id, m.typeId]));
  return {
    slots: slots
      .filter((s) => !period.examTypeId || typeOf.get(s.examId) === period.examTypeId)
      .map((s) => ({ ...s, classIds: s.classIds.filter((c) => coveredSet.has(c)) }))
      .filter((s) => s.classIds.length > 0),
    classIds: coveredSet,
  };
}

/** Peserta tiap ujian beserta ruangnya (penempatan semester ujian + jenis ujian masa itu; null = belum berruang). */
async function participantsOf(tx: Tx, period: ExamPeriod, slots: ExamSlot[]): Promise<Participant[]> {
  if (!slots.length) return [];
  const exams = await tx
    .select({ id: exam.id, semesterId: exam.semesterId, yearId: semester.academicYearId })
    .from(exam)
    .innerJoin(semester, eq(semester.id, exam.semesterId))
    .where(
      inArray(
        exam.id,
        slots.map((s) => s.examId),
      ),
    );
  const examMeta = new Map(exams.map((e) => [e.id, e]));
  const out: Participant[] = [];
  for (const slot of slots) {
    const meta = examMeta.get(slot.examId);
    if (!meta) continue;
    const people = await tx
      .select({
        studentId: student.id,
        name: student.name,
        nis: student.nis,
        classId: classRoom.id,
        className: classRoom.name,
      })
      .from(enrollment)
      .innerJoin(student, eq(student.id, enrollment.studentId))
      .innerJoin(classRoom, eq(classRoom.id, enrollment.classId))
      .where(
        and(
          eq(enrollment.academicYearId, meta.yearId),
          inArray(enrollment.classId, slot.classIds),
          eq(student.status, 'active'),
          sql`${student.deletedAt} is null`,
        ),
      )
      .orderBy(asc(classRoom.name), asc(student.name), asc(student.id));
    const rooms = new Map<string, string>();
    if (period.examTypeId && people.length) {
      const rows = await tx
        .select({ studentId: examRoomAssignment.studentId, roomId: examRoomAssignment.roomId })
        .from(examRoomAssignment)
        .where(
          and(
            eq(examRoomAssignment.semesterId, meta.semesterId),
            eq(examRoomAssignment.examTypeId, period.examTypeId),
            inArray(
              examRoomAssignment.studentId,
              people.map((p) => p.studentId),
            ),
          ),
        );
      for (const r of rows) rooms.set(r.studentId, r.roomId);
    }
    for (const p of people) {
      out.push({
        ...p,
        nis: p.nis ?? '',
        examId: slot.examId,
        subjectName: slot.subjectName,
        roomId: rooms.get(p.studentId) ?? null,
      });
    }
  }
  return out;
}

type ProctorRow = typeof examProctor.$inferSelect;

/** Pengawas Drizzle-row -> bentuk respons (nama tempat dan guru dicari sekali per pemanggilan). */
async function present(tx: Tx, rows: ProctorRow[]) {
  if (!rows.length) return [];
  const [rooms, classes, teachers] = await Promise.all([
    tx.select({ id: examRoom.id, name: examRoom.name }).from(examRoom),
    tx.select({ id: classRoom.id, name: classRoom.name }).from(classRoom),
    tx.select({ id: teacher.id, name: teacher.fullName }).from(teacher),
  ]);
  const roomName = new Map(rooms.map((r) => [r.id, r.name]));
  const className = new Map(classes.map((c) => [c.id, c.name]));
  const teacherName = new Map(teachers.map((x) => [x.id, x.name]));
  return rows.map((r) => ({
    id: r.id,
    eventId: r.eventId,
    placeKind: (r.roomId ? 'room' : 'class') as 'room' | 'class',
    placeId: (r.roomId ?? r.classId) as string,
    placeName: (r.roomId ? roomName.get(r.roomId) : className.get(r.classId as string)) ?? '',
    date: r.date,
    startsAt: r.startsAt,
    endsAt: r.endsAt,
    teacherId: r.teacherId,
    teacherName: teacherName.get(r.teacherId) ?? '',
  }));
}

async function periodOrThrow(tx: Tx, eventId: string): Promise<ExamPeriod> {
  const [p] = await tx.select().from(calendarEvent).where(eq(calendarEvent.id, eventId));
  if (!p || p.type !== 'exam') throw new HttpError(404, 'not_found', 'Masa ujian tidak ditemukan.');
  return p;
}

/** Peserta di tempat penugasan itu untuk ujian-ujian yang beririsan dengan jamnya. */
async function rosterOf(tx: Tx, pr: ProctorRow) {
  const period = await periodOrThrow(tx, pr.eventId);
  const { slots } = await periodExams(tx, period, pr.date);
  const inSession = slots.filter((s) => overlaps(s.startsAt, s.endsAt, pr.startsAt, pr.endsAt));
  const all = await participantsOf(tx, period, inSession);
  const people = all.filter((p) =>
    pr.roomId ? p.roomId === pr.roomId : p.classId === pr.classId && p.roomId === null,
  );
  const used = new Set(people.map((p) => p.examId));
  const attempts = people.length
    ? await tx
        .select()
        .from(examAttempt)
        .where(inArray(examAttempt.examId, [...used]))
    : [];
  const attemptOf = new Map(attempts.map((a) => [`${a.examId}:${a.studentId}`, a]));
  return {
    exams: inSession.filter((s) => used.has(s.examId)),
    rows: people.map((p) => {
      const a = attemptOf.get(`${p.examId}:${p.studentId}`);
      return {
        examId: p.examId,
        subjectName: p.subjectName,
        studentId: p.studentId,
        name: p.name,
        nis: p.nis,
        className: p.className,
        absent: a?.absent ?? false,
        started: !!a?.startedAt,
        submitted: !!a?.submittedAt,
      };
    }),
  };
}

const examOut = (s: ExamSlot) => ({
  examId: s.examId,
  title: s.title,
  subjectName: s.subjectName,
  label: s.label,
  mode: s.mode,
});

/** Penugasan pengawas ujian: sesi per masa ujian, cek bentrok, jadwal guru, dan kehadiran peserta oleh pengawas (modul `exams`). */
export async function examProctorRoutes(instance: FastifyInstance) {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const tenant = <T>(request: { ctx?: TenantContext; server: FastifyInstance }, fn: (tx: Tx) => Promise<T>) =>
    withTenant(request.server.tenantDb, [(request.ctx as TenantContext).schoolId], fn);

  /** Validasi, cek bentrok, lalu simpan satu penugasan. */
  async function assign(tx: Tx, ctx: TenantContext, b: ProctorInput) {
    const period = await periodOrThrow(tx, b.eventId);
    if (b.date < period.startsOn || b.date > period.endsOn) {
      throw new HttpError(400, 'validation', 'Tanggal berada di luar masa ujian.');
    }
    const [t] = await tx
      .select({ id: teacher.id, name: teacher.fullName })
      .from(teacher)
      .where(eq(teacher.id, b.teacherId));
    if (!t) throw invalidRef('Guru');
    let placeName: string;
    if (b.roomId) {
      const [r] = await tx.select({ name: examRoom.name }).from(examRoom).where(eq(examRoom.id, b.roomId));
      if (!r) throw invalidRef('Ruang');
      placeName = r.name;
    } else {
      const [c] = await tx
        .select({ name: classRoom.name })
        .from(classRoom)
        .where(eq(classRoom.id, b.classId as string));
      if (!c) throw invalidRef('Kelas');
      placeName = c.name;
    }
    const same = await tx
      .select()
      .from(examProctor)
      .where(and(eq(examProctor.teacherId, b.teacherId), eq(examProctor.date, b.date)));
    const clash = same.find((x) => overlaps(x.startsAt, x.endsAt, b.startsAt, b.endsAt));
    if (clash) {
      const [where] = await present(tx, [clash]);
      throw new HttpError(
        409,
        'proctor_clash',
        `${t.name} sudah mengawas di ${where?.placeName ?? 'tempat lain'} pukul ${clash.startsAt}-${clash.endsAt} pada tanggal itu.`,
      );
    }
    const [row] = await tx
      .insert(examProctor)
      .values({
        schoolId: ctx.schoolId,
        eventId: b.eventId,
        roomId: b.roomId ?? null,
        classId: b.classId ?? null,
        date: b.date,
        startsAt: b.startsAt,
        endsAt: b.endsAt,
        teacherId: b.teacherId,
        createdBy: ctx.userId,
      })
      .returning();
    await audit(tx, ctx, 'exam.proctor_assign', 'exam_proctor', row!.id, {
      eventId: b.eventId,
      place: placeName,
      date: b.date,
      startsAt: b.startsAt,
      endsAt: b.endsAt,
      teacherId: b.teacherId,
    });
    return row!;
  }

  /** Penugasan milik guru yang login, atau `exam:manage`; selain itu 403. */
  async function proctorForRoster(tx: Tx, ctx: TenantContext, id: string) {
    const [pr] = await tx.select().from(examProctor).where(eq(examProctor.id, id));
    if (!pr) throw new HttpError(404, 'not_found', 'Penugasan tidak ditemukan.');
    if (!ctx.permissions.has('exam:manage')) {
      const [t] = await tx
        .select({ memberId: teacher.memberId })
        .from(teacher)
        .where(eq(teacher.id, pr.teacherId));
      if (t?.memberId !== ctx.memberId) {
        throw new HttpError(
          403,
          'forbidden',
          'Hanya pengawas penugasan ini yang boleh mengisi kehadirannya.',
        );
      }
    }
    return pr;
  }

  app.get(
    '/v1/exam/periods',
    {
      onRequest: manageGate,
      schema: {
        tags: tag,
        summary: 'Daftar masa ujian',
        description:
          'Izin: `exam:manage`; modul `exams`. Acara kalender bertipe `exam` (masa ujian), terbaru dulu, maks. 100. Dipakai ' +
          'memilih masa ujian untuk penugasan pengawas tanpa memerlukan izin kalender.',
        headers: schoolHeader,
        response: {
          200: z.array(z.object({ id: z.uuid(), title: z.string(), startsOn: dateStr, endsOn: dateStr })),
          ...guarded,
        },
      },
    },
    async (request) =>
      tenant(request, (tx) =>
        tx
          .select({
            id: calendarEvent.id,
            title: calendarEvent.title,
            startsOn: calendarEvent.startsOn,
            endsOn: calendarEvent.endsOn,
          })
          .from(calendarEvent)
          .where(eq(calendarEvent.type, 'exam'))
          .orderBy(desc(calendarEvent.startsOn))
          .limit(100),
      ),
  );

  app.get(
    '/v1/exam/periods/:eventId/sessions',
    {
      onRequest: manageGate,
      schema: {
        tags: tag,
        summary: 'Sesi dan tempat pengawasan sebuah masa ujian',
        description:
          'Izin: `exam:manage`; modul `exams`. Per tanggal dalam masa ujian (acara kalender tipe `exam`): sesi = rentang jam ujian ' +
          '`ready` yang terjadwal (ujian dengan jam mulai dan selesai sama digabung). Ujian dihitung bila kelas pesertanya tercakup ' +
          'masa itu dan, bila masa itu punya jenis ujian, jenis ujiannya sama. `places` = ruang yang dipakai peserta sesi itu ' +
          '(penempatan ruang semester ujian dan jenis ujian masa itu); peserta yang belum berruang (atau semua peserta bila masa ' +
          'itu tanpa jenis ujian/penempatan) dihitung per kelas. Tiap tempat memuat pengawas yang jamnya beririsan dengan sesi. ' +
          '`teachers` = guru aktif untuk dipilih. Masa ujian bukan tipe `exam` atau tidak ada: 404 `not_found`; masa lebih dari ' +
          `${MAX_DAYS} hari: 400 \`validation\`.`,
        headers: schoolHeader,
        params: z.object({ eventId: z.uuid() }),
        response: { 200: sessionsSchema, 400: errorSchema, 404: errorSchema, ...guarded },
      },
    },
    async (request) =>
      tenant(request, async (tx) => {
        const period = await periodOrThrow(tx, request.params.eventId);
        const dates = datesBetween(period.startsOn, period.endsOn);
        if (dates.length > MAX_DAYS)
          throw new HttpError(400, 'validation', `Masa ujian maksimal ${MAX_DAYS} hari.`);
        const [teachers, procRows] = await Promise.all([
          tx
            .select({ id: teacher.id, name: teacher.fullName })
            .from(teacher)
            .where(eq(teacher.status, 'active'))
            .orderBy(asc(teacher.name)),
          tx
            .select()
            .from(examProctor)
            .where(
              and(
                eq(examProctor.eventId, period.id),
                gte(examProctor.date, period.startsOn),
                lte(examProctor.date, period.endsOn),
              ),
            ),
        ]);
        const procs = await present(tx, procRows);
        const rooms = await tx.select({ id: examRoom.id, name: examRoom.name }).from(examRoom);
        const roomName = new Map(rooms.map((r) => [r.id, r.name]));
        const days = [];
        for (const date of dates) {
          const { slots } = await periodExams(tx, period, date);
          const bySession = new Map<string, ExamSlot[]>();
          for (const s of slots)
            bySession.set(`${s.startsAt}-${s.endsAt}`, [
              ...(bySession.get(`${s.startsAt}-${s.endsAt}`) ?? []),
              s,
            ]);
          const sessions = [];
          for (const group of bySession.values()) {
            const first = group[0] as ExamSlot;
            const people = await participantsOf(tx, period, group);
            const places = new Map<
              string,
              { kind: 'room' | 'class'; id: string; name: string; students: Set<string> }
            >();
            for (const p of people) {
              const kind = p.roomId ? 'room' : 'class';
              const id = (p.roomId ?? p.classId) as string;
              const place = places.get(id) ?? {
                kind,
                id,
                name: (p.roomId ? roomName.get(p.roomId) : p.className) ?? '',
                students: new Set(),
              };
              place.students.add(p.studentId);
              places.set(id, place);
            }
            sessions.push({
              startsAt: first.startsAt,
              endsAt: first.endsAt,
              exams: group.map(examOut),
              places: [...places.values()]
                .sort((a, b) => a.name.localeCompare(b.name, 'id'))
                .map((p) => ({
                  kind: p.kind,
                  id: p.id,
                  name: p.name,
                  studentCount: p.students.size,
                  proctors: procs
                    .filter(
                      (x) =>
                        x.date === date &&
                        x.placeId === p.id &&
                        overlaps(x.startsAt, x.endsAt, first.startsAt, first.endsAt),
                    )
                    .map((x) => ({ id: x.id, teacherId: x.teacherId, teacherName: x.teacherName })),
                })),
            });
          }
          sessions.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
          if (sessions.length) days.push({ date, sessions });
        }
        return {
          event: {
            id: period.id,
            title: period.title,
            startsOn: period.startsOn,
            endsOn: period.endsOn,
            examTypeId: period.examTypeId,
          },
          teachers,
          days,
        };
      }),
  );

  app.post(
    '/v1/exam/proctors',
    {
      onRequest: manageGate,
      schema: {
        tags: tag,
        summary: 'Tugaskan pengawas ujian',
        description:
          'Izin: `exam:manage`; modul `exams`. Isi tepat satu dari `roomId` atau `classId`. Tanggal harus di dalam masa ujian, jam ' +
          'HH:MM berurutan; masa ujian tidak ada: 404 `not_found`; ruang, kelas, atau guru bukan milik sekolah: 400 ' +
          '`invalid_reference`. Guru yang sama sudah mengawas di tempat lain pada tanggal itu dengan jam beririsan: 409 ' +
          '`proctor_clash` (pesan menyebut tempatnya).',
        headers: schoolHeader,
        body: proctorBody,
        response: { 201: proctorSchema, 400: errorSchema, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request, reply) => {
      const ctx = request.ctx as TenantContext;
      const created = await conflictAs409('Penugasan itu sudah ada.', () =>
        tenant(request, async (tx) => {
          const row = await assign(tx, ctx, request.body);
          return (await present(tx, [row]))[0]!;
        }),
      );
      return reply.code(201).send(created);
    },
  );

  app.post(
    '/v1/exam/proctors/bulk',
    {
      onRequest: manageGate,
      schema: {
        tags: tag,
        summary: 'Tugaskan banyak pengawas sekaligus',
        description:
          `Izin: \`exam:manage\`; modul \`exams\`. Maks. ${MAX_BULK} penugasan, semua-atau-tidak: satu galat (validasi, ` +
          '`proctor_clash` termasuk antar-isi permintaan ini) membatalkan seluruhnya. Aturan tiap isi sama dengan `POST /v1/exam/proctors`.',
        headers: schoolHeader,
        body: z.object({ items: z.array(proctorBody).min(1).max(MAX_BULK) }),
        response: {
          201: z.array(proctorSchema),
          400: errorSchema,
          404: errorSchema,
          409: errorSchema,
          ...guarded,
        },
      },
    },
    async (request, reply) => {
      const ctx = request.ctx as TenantContext;
      const created = await conflictAs409('Ada penugasan yang sudah ada.', () =>
        tenant(request, async (tx) => {
          const rows: ProctorRow[] = [];
          for (const item of request.body.items) rows.push(await assign(tx, ctx, item));
          return present(tx, rows);
        }),
      );
      return reply.code(201).send(created);
    },
  );

  app.delete(
    '/v1/exam/proctors/:id',
    {
      onRequest: manageGate,
      schema: {
        tags: tag,
        summary: 'Cabut penugasan pengawas',
        description:
          'Izin: `exam:manage`; modul `exams`. 404 `not_found`. Kehadiran yang sudah ditandai tidak berubah.',
        headers: schoolHeader,
        params: idParams,
        response: { 200: ok, 404: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      await tenant(request, async (tx) => {
        const rows = await tx.delete(examProctor).where(eq(examProctor.id, request.params.id)).returning();
        if (!rows[0]) throw new HttpError(404, 'not_found', 'Penugasan tidak ditemukan.');
        await audit(tx, ctx, 'exam.proctor_remove', 'exam_proctor', rows[0].id, {
          date: rows[0].date,
          teacherId: rows[0].teacherId,
        });
      });
      return { ok: true as const };
    },
  );

  app.get(
    '/v1/exam/proctors/mine',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Jadwal mengawas saya',
        description:
          'Izin: `exam:read`; modul `exams`. Penugasan guru yang login (guru yang tertaut ke akun lewat `memberId`); akun tanpa ' +
          'data guru menerima daftar kosong. Pilih `date` (satu hari) atau `from` + `to` (rentang); tanpa keduanya = hari ini ' +
          '(Asia/Jakarta). Urut tanggal lalu jam. `exams` dan `studentCount` = ujian dan jumlah peserta di tempat itu.',
        headers: schoolHeader,
        querystring: z.object({ date: dateStr.optional(), from: dateStr.optional(), to: dateStr.optional() }),
        response: { 200: z.array(mineSchema), 400: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { date, from, to } = request.query;
      const start = date ?? from ?? todayInJakarta();
      const end = date ?? to ?? start;
      if (end < start) throw new HttpError(400, 'validation', 'Rentang tanggal terbalik.');
      return tenant(request, async (tx) => {
        const [t] = await tx
          .select({ id: teacher.id })
          .from(teacher)
          .where(eq(teacher.memberId, ctx.memberId));
        if (!t) return [];
        const rows = await tx
          .select()
          .from(examProctor)
          .where(
            and(eq(examProctor.teacherId, t.id), gte(examProctor.date, start), lte(examProctor.date, end)),
          )
          .orderBy(asc(examProctor.date), asc(examProctor.startsAt));
        const shown = await present(tx, rows);
        const out = [];
        for (const [i, pr] of rows.entries()) {
          const r = await rosterOf(tx, pr);
          const [ev] = await tx
            .select({ title: calendarEvent.title })
            .from(calendarEvent)
            .where(eq(calendarEvent.id, pr.eventId));
          out.push({
            ...(shown[i] as (typeof shown)[number]),
            eventTitle: ev?.title ?? '',
            exams: r.exams.map(examOut),
            studentCount: new Set(r.rows.map((x) => x.studentId)).size,
          });
        }
        return out;
      });
    },
  );

  app.get(
    '/v1/exam/proctors/:id/roster',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Daftar peserta di tempat pengawasan',
        description:
          'Izin: `exam:read`; modul `exams`; hanya guru pengawas penugasan itu atau pemegang `exam:manage` (selain itu 403 ' +
          '`forbidden`). Satu baris per murid per ujian yang beririsan dengan jam penugasan: `absent` = ditandai tidak hadir, ' +
          '`started`/`submitted` = status CBT. Tempat berupa ruang: murid yang ditempatkan di ruang itu; berupa kelas: murid ' +
          'kelas itu yang tidak punya ruang. 404 `not_found`.',
        headers: schoolHeader,
        params: idParams,
        response: { 200: rosterSchema, 404: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      return tenant(request, async (tx) => {
        const pr = await proctorForRoster(tx, ctx, request.params.id);
        const r = await rosterOf(tx, pr);
        return { proctor: (await present(tx, [pr]))[0]!, exams: r.exams.map(examOut), rows: r.rows };
      });
    },
  );

  app.put(
    '/v1/exam/proctors/:id/roster',
    {
      onRequest: readGate,
      schema: {
        tags: tag,
        summary: 'Tandai kehadiran peserta oleh pengawas',
        description:
          'Izin: `exam:read`; modul `exams`; hanya guru pengawas penugasan itu atau pemegang `exam:manage` (403 `forbidden`). ' +
          '`records`: `absent` true/false per murid per ujian, disimpan ke `exam_attempt.absent` (idempotent). Murid atau ujian ' +
          'yang bukan bagian daftar tempat ini: 400 `invalid_reference`. Murid yang sudah memulai CBT tidak boleh ditandai absen: ' +
          '409 `attempt_started` dan tidak ada yang berubah. Nilai dan jawaban tidak disentuh.',
        headers: schoolHeader,
        params: idParams,
        body: z.object({
          records: z
            .array(z.object({ examId: z.uuid(), studentId: z.uuid(), absent: z.boolean() }))
            .min(1)
            .max(500),
        }),
        response: { 200: ok, 400: errorSchema, 404: errorSchema, 409: errorSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      await tenant(request, async (tx) => {
        const pr = await proctorForRoster(tx, ctx, request.params.id);
        const { rows } = await rosterOf(tx, pr);
        const known = new Map(rows.map((r) => [`${r.examId}:${r.studentId}`, r]));
        for (const rec of request.body.records) {
          const row = known.get(`${rec.examId}:${rec.studentId}`);
          if (!row) throw invalidRef('Peserta (murid/ujian) di tempat ini');
          if (rec.absent && row.started) {
            throw new HttpError(
              409,
              'attempt_started',
              `${row.name} sudah memulai ujian di layar, tidak bisa ditandai absen.`,
            );
          }
        }
        const now = new Date();
        for (const rec of request.body.records) {
          // Hadir = tidak ada catatan absen; jangan membuat baris percobaan kosong (dipakai penanda "sudah diisi" di nilai).
          if (!rec.absent) {
            await tx
              .update(examAttempt)
              .set({ absent: false, updatedBy: ctx.userId, updatedAt: now })
              .where(and(eq(examAttempt.examId, rec.examId), eq(examAttempt.studentId, rec.studentId)));
            continue;
          }
          await tx
            .insert(examAttempt)
            .values({
              schoolId: ctx.schoolId,
              examId: rec.examId,
              studentId: rec.studentId,
              absent: true,
              updatedBy: ctx.userId,
            })
            .onConflictDoUpdate({
              target: [examAttempt.examId, examAttempt.studentId],
              set: { absent: true, updatedBy: ctx.userId, updatedAt: now },
            });
        }
        await audit(tx, ctx, 'exam.proctor_roster', 'exam_proctor', pr.id, {
          absent: request.body.records.filter((r) => r.absent).length,
          present: request.body.records.filter((r) => !r.absent).length,
        });
      });
      return { ok: true as const };
    },
  );
}
