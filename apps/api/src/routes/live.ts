import { CORE_MODULES } from '@edusync/contracts';
import {
  academicYear,
  and,
  asc,
  classRoom,
  classSubjectParticipation,
  count,
  dailyAttendance,
  desc,
  enrollment,
  entitlement,
  eq,
  extracurricularSession,
  finPayment,
  gt,
  gte,
  inArray,
  isNull,
  lessonPeriod,
  lt,
  lte,
  msgMessage,
  scheduleEntry,
  sql,
  student,
  subject,
  type Tx,
  tapEvent,
  withTenant,
} from '@edusync/db';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { closureOn } from '../attendance-lib';
import { examDay } from '../exam-period-lib';
import { jakarta, weekdayOf } from '../gate';
import { requireModule, requirePermission, requireTenant, type TenantContext } from '../identity/guards';
import { lessonTakerCounts } from '../lesson-roster-lib';
import { type PeriodSlot, periodState, startOfJakartaDay } from '../live-lib';
import { scheduleAppliesOn } from '../schedule-lib';
import { guarded, schoolHeader } from './helpers';

const tag = ['Live'];
const MAX_RUNNING = 30;
const FIRST_LOAD_MS = 10 * 60_000;

const closedSchema = z.object({ type: z.enum(['holiday', 'break']), title: z.string() }).nullable();

const snapshotSchema = z.object({
  date: z.string().describe('Tanggal hari ini menurut zona waktu sekolah, TTTT-BB-HH'),
  time: z.string().describe('Jam sekarang menurut zona waktu sekolah, HH:MM'),
  closed: closedSchema,
  attendance: z
    .object({
      total: z.number().int(),
      present: z.number().int(),
      late: z.number().int(),
      excused: z.number().int(),
      sick: z.number().int(),
      absent: z.number().int(),
      notYet: z.number().int(),
    })
    .nullable(),
  lessons: z
    .object({
      running: z.array(
        z.object({
          className: z.string(),
          subjectName: z.string(),
          periodNumber: z.number().int(),
          startsAt: z.string(),
          endsAt: z.string(),
        }),
      ),
      currentPeriod: z.number().int().nullable(),
      nextPeriodStartsAt: z.string().nullable(),
      unfilled: z.number().int(),
    })
    .nullable(),
  finance: z
    .object({
      openInvoices: z.number().int(),
      outstanding: z.number().int(),
      overdueOutstanding: z.number().int(),
      paidToday: z.number().int(),
    })
    .nullable(),
  messaging: z.object({ queued: z.number().int(), failed24h: z.number().int() }).nullable(),
  extracurricular: z.object({ sessionsToday: z.number().int() }).nullable(),
});

const classesSchema = z.object({
  date: z.string(),
  time: z.string(),
  closed: closedSchema,
  classes: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      level: z.string(),
      total: z.number().int(),
      present: z.number().int(),
      late: z.number().int(),
      excused: z.number().int(),
      sick: z.number().int(),
      absent: z.number().int(),
      notYet: z.number().int(),
      lesson: z.object({ subjectName: z.string(), periodNumber: z.number().int() }).nullable(),
      unfilled: z.number().int(),
    }),
  ),
});

const eventsSchema = z.object({
  events: z.array(
    z.object({
      id: z.uuid(),
      kind: z.enum(['arrival', 'departure']),
      at: z.string(),
      className: z.string().nullable(),
      studentName: z.string().nullable(),
    }),
  ),
  cursor: z.string(),
});

/** Awal hari ini atau `after`, mana yang lebih akhir. */
const laterOf = (a: Date, b: Date) => (a.getTime() >= b.getTime() ? a : b);

/**
 * Sel jadwal hari ini (tahun ajaran aktif) yang sudah mulai tetapi belum punya satu pun catatan absensi jam.
 * Mapel pilihan: sel tanpa satu pun murid pengambil tidak pernah bisa terisi, jadi tidak dihitung.
 */
async function unfilledCells(tx: Tx, date: string, time: string) {
  const day = await examDay(tx, date);
  const all = await tx
    .select({
      id: scheduleEntry.id,
      classId: scheduleEntry.classId,
      subjectId: scheduleEntry.subjectId,
      semesterId: scheduleEntry.semesterId,
      academicYearId: scheduleEntry.academicYearId,
      startsAt: lessonPeriod.startsAt,
      endsAt: lessonPeriod.endsAt,
    })
    .from(scheduleEntry)
    .innerJoin(
      academicYear,
      and(eq(academicYear.id, scheduleEntry.academicYearId), eq(academicYear.isActive, true)),
    )
    .innerJoin(lessonPeriod, eq(lessonPeriod.id, scheduleEntry.periodId))
    .where(
      and(
        eq(scheduleEntry.weekday, weekdayOf(date)),
        scheduleAppliesOn(date),
        lte(lessonPeriod.startsAt, time),
        sql`not exists (select 1 from lesson_attendance la where la.schedule_entry_id = ${scheduleEntry.id} and la.date = ${date}::date)`,
      ),
    );
  // Jam yang digantikan ujian tidak pernah diabsen, jadi tidak dihitung "belum diabsen".
  const cells = all.filter((c) => day.keeps(c));
  if (cells.length === 0) return cells;
  const [marked] = await tx
    .select({ id: classSubjectParticipation.id })
    .from(classSubjectParticipation)
    .limit(1);
  if (!marked) return cells;
  const takers = await lessonTakerCounts(tx, cells, date);
  return cells.filter((c) => takers.get(c.id) !== 0);
}

/**
 * Dashboard hidup "Sekolah Hidup": ringkasan hari ini dan aliran tap gerbang. Siapa pun anggota sekolah boleh memanggil;
 * tiap bagian hanya diisi bila modulnya aktif dan pengguna punya izinnya.
 */
export async function liveRoutes(instance: FastifyInstance) {
  const app = instance.withTypeProvider<ZodTypeProvider>();
  const tenant = <T>(request: { ctx?: TenantContext; server: FastifyInstance }, fn: (tx: Tx) => Promise<T>) =>
    withTenant(request.server.tenantDb, [(request.ctx as TenantContext).schoolId], fn);

  /** Modul berbayar yang aktif untuk sekolah ini. */
  const activeModules = async (tx: Tx) => {
    const rows = await tx
      .select({ key: entitlement.moduleKey })
      .from(entitlement)
      .where(gt(entitlement.validUntil, new Date()));
    return new Set([...rows.map((r) => r.key), ...CORE_MODULES]);
  };

  app.get(
    '/v1/live/snapshot',
    {
      onRequest: [requireTenant],
      schema: {
        tags: tag,
        summary: 'Ringkasan hidup hari ini',
        description:
          'Anggota sekolah mana pun boleh memanggil (tanpa izin khusus). Tiap bagian null bila modulnya tidak aktif ATAU ' +
          'pengguna tidak punya izinnya: `attendance` dan `lessons` (modul `attendance` + `attendance:read`), `finance` ' +
          '(modul `finance` + `finance:read`), `messaging` (modul `messaging` + `message:read`), `extracurricular` ' +
          '(modul `extracurricular` + `extracurricular:read`). `date`/`time` menurut zona waktu sekolah. `closed` = libur ' +
          'atau jeda kalender sekolah hari ini. `attendance` dihitung seperti `summary` pada `/v1/gate/daily` (murid aktif ' +
          'di tahun ajaran aktif, tanpa daftar murid). `lessons.running` = jam yang sedang berlangsung menurut jadwal hari ' +
          'ini di tahun ajaran aktif (maksimal 30; kosong pada hari libur/Minggu); `currentPeriod` nomor jam yang ' +
          'berlangsung, `nextPeriodStartsAt` jam mulai jam berikutnya (HH:MM), `unfilled` = jumlah sel jadwal hari ini ' +
          'yang sudah mulai tetapi belum ada satu pun catatan absensi jamnya. `finance` = agregat tagihan tidak batal ' +
          'semua tahun ajaran (`openInvoices` yang masih bersisa, `outstanding` total sisa, `overdueOutstanding` sisa ' +
          'yang jatuh temponya sebelum hari ini) dan `paidToday` = total kwitansi tidak batal hari ini (rupiah). ' +
          '`messaging.queued` = pesan antre/sedang dikirim; `failed24h` = pesan gagal yang dibuat 24 jam terakhir. ' +
          '`extracurricular.sessionsToday` = pertemuan ekstrakurikuler bertanggal hari ini. Ringan dan hanya agregat; ' +
          'aman dipanggil berkala.',
        headers: schoolHeader,
        response: { 200: snapshotSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const now = new Date();
      return tenant(request, async (tx) => {
        const { date, time } = jakarta(now);
        const modules = await activeModules(tx);
        const can = (module: string, permission: string) =>
          modules.has(module) && ctx.permissions.has(permission);
        const closed = (await closureOn(tx, date)) as z.infer<typeof closedSchema>;

        let attendance: z.infer<typeof snapshotSchema>['attendance'] = null;
        let lessons: z.infer<typeof snapshotSchema>['lessons'] = null;
        if (can('attendance', 'attendance:read')) {
          const st = dailyAttendance.status;
          const nStatus = (s: string) => sql<number>`count(*) filter (where ${st} = ${s})::int`;
          const [row] = await tx
            .select({
              total: sql<number>`count(*)::int`,
              present: nStatus('present'),
              late: nStatus('late'),
              excused: nStatus('excused'),
              sick: nStatus('sick'),
              absent: nStatus('absent'),
              notYet: sql<number>`count(*) filter (where ${st} is null)::int`,
            })
            .from(enrollment)
            .innerJoin(
              academicYear,
              and(eq(academicYear.id, enrollment.academicYearId), eq(academicYear.isActive, true)),
            )
            .innerJoin(student, eq(student.id, enrollment.studentId))
            .leftJoin(
              dailyAttendance,
              and(eq(dailyAttendance.studentId, student.id), eq(dailyAttendance.date, date)),
            )
            .where(and(isNull(student.deletedAt), eq(student.status, 'active')));
          attendance = row ?? { total: 0, present: 0, late: 0, excused: 0, sick: 0, absent: 0, notYet: 0 };

          const weekday = weekdayOf(date);
          const teaching = weekday <= 6 && !closed;
          const periods: PeriodSlot[] = teaching
            ? await tx
                .select({
                  number: lessonPeriod.number,
                  startsAt: lessonPeriod.startsAt,
                  endsAt: lessonPeriod.endsAt,
                })
                .from(lessonPeriod)
            : [];
          const state = periodState(periods, time);
          const day = teaching ? await examDay(tx, date) : null;
          const runningAll = teaching
            ? await tx
                .select({
                  classId: scheduleEntry.classId,
                  className: classRoom.name,
                  subjectName: subject.name,
                  periodNumber: lessonPeriod.number,
                  startsAt: lessonPeriod.startsAt,
                  endsAt: lessonPeriod.endsAt,
                })
                .from(scheduleEntry)
                .innerJoin(
                  academicYear,
                  and(eq(academicYear.id, scheduleEntry.academicYearId), eq(academicYear.isActive, true)),
                )
                .innerJoin(classRoom, eq(classRoom.id, scheduleEntry.classId))
                .innerJoin(subject, eq(subject.id, scheduleEntry.subjectId))
                .innerJoin(lessonPeriod, eq(lessonPeriod.id, scheduleEntry.periodId))
                .where(
                  and(
                    eq(scheduleEntry.weekday, weekday),
                    scheduleAppliesOn(date),
                    lte(lessonPeriod.startsAt, time),
                    gt(lessonPeriod.endsAt, time),
                  ),
                )
                .orderBy(asc(lessonPeriod.number), asc(classRoom.name))
            : [];
          const running = runningAll
            .filter((r) => day?.keeps(r) ?? true)
            .slice(0, MAX_RUNNING)
            .map(({ classId: _c, ...r }) => r);
          const unfilledCount = teaching ? (await unfilledCells(tx, date, time)).length : 0;
          lessons = {
            running,
            currentPeriod: state.currentPeriod,
            nextPeriodStartsAt: state.nextPeriodStartsAt,
            unfilled: unfilledCount,
          };
        }

        let finance: z.infer<typeof snapshotSchema>['finance'] = null;
        if (can('finance', 'finance:read')) {
          // Sisa per tagihan = netto - kwitansi tidak batal (tidak pernah negatif); tagihan batal tidak dihitung.
          const agg = await tx.execute<{ open_invoices: number; outstanding: string; overdue: string }>(sql`
            select count(*) filter (where o.outstanding > 0)::int as open_invoices,
                   coalesce(sum(o.outstanding), 0)::bigint as outstanding,
                   coalesce(sum(o.outstanding) filter (where o.due_date < ${date}::date), 0)::bigint as overdue
            from (
              select greatest(0, i.amount - i.discount - coalesce((
                       select sum(pi.amount) from fin_payment_item pi join fin_payment p on p.id = pi.payment_id
                       where pi.invoice_id = i.id and p.voided_at is null), 0)) as outstanding,
                     i.due_date
              from fin_invoice i
              where i.status = 'open'
            ) o`);
          const [paid] = await tx
            .select({ v: sql<string>`coalesce(sum(${finPayment.total}), 0)::bigint` })
            .from(finPayment)
            .where(
              and(
                isNull(finPayment.voidedAt),
                gte(finPayment.paidAt, startOfJakartaDay(date)),
                lt(finPayment.paidAt, new Date(startOfJakartaDay(date).getTime() + 86_400_000)),
              ),
            );
          const a = agg.rows[0];
          finance = {
            openInvoices: Number(a?.open_invoices ?? 0),
            outstanding: Number(a?.outstanding ?? 0),
            overdueOutstanding: Number(a?.overdue ?? 0),
            paidToday: Number(paid?.v ?? 0),
          };
        }

        let messaging: z.infer<typeof snapshotSchema>['messaging'] = null;
        if (can('messaging', 'message:read')) {
          const [queued] = await tx
            .select({ n: count() })
            .from(msgMessage)
            .where(inArray(msgMessage.status, ['queued', 'sending']));
          const [failed] = await tx
            .select({ n: count() })
            .from(msgMessage)
            .where(
              and(
                gte(msgMessage.createdAt, new Date(now.getTime() - 86_400_000)),
                eq(msgMessage.status, 'failed'),
              ),
            );
          messaging = { queued: queued?.n ?? 0, failed24h: failed?.n ?? 0 };
        }

        let extracurricular: z.infer<typeof snapshotSchema>['extracurricular'] = null;
        if (can('extracurricular', 'extracurricular:read')) {
          const [row] = await tx
            .select({ n: count() })
            .from(extracurricularSession)
            .where(eq(extracurricularSession.date, date));
          extracurricular = { sessionsToday: row?.n ?? 0 };
        }

        return { date, time, closed, attendance, lessons, finance, messaging, extracurricular };
      });
    },
  );

  app.get(
    '/v1/live/classes',
    {
      onRequest: [requirePermission('attendance:read'), requireModule('attendance')],
      schema: {
        tags: tag,
        summary: 'Ringkasan hidup per kelas hari ini',
        description:
          'Izin: `attendance:read` (modul `attendance`). Denah kelas di dashboard. Satu baris per kelas di tahun ajaran aktif (urut tingkat lalu nama): kehadiran ' +
          'harian hari ini dihitung seperti `attendance` pada `/v1/live/snapshot` tetapi per kelas, `lesson` = jam yang ' +
          'sedang berlangsung di kelas itu (null bila tidak ada), `unfilled` = sel jadwal kelas itu yang sudah mulai ' +
          'tetapi belum diabsen (aturan sama dengan `lessons.unfilled`). Pada hari libur/Minggu `lesson` null dan ' +
          '`unfilled` 0. Hanya agregat; aman dipanggil berkala.',
        headers: schoolHeader,
        response: { 200: classesSchema, ...guarded },
      },
    },
    async (request) =>
      tenant(request, async (tx) => {
        const { date, time } = jakarta(new Date());
        const closed = (await closureOn(tx, date)) as z.infer<typeof closedSchema>;
        const weekday = weekdayOf(date);
        const teaching = weekday <= 6 && !closed;

        const rooms = await tx
          .select({ id: classRoom.id, name: classRoom.name, level: classRoom.level })
          .from(classRoom)
          .innerJoin(
            academicYear,
            and(eq(academicYear.id, classRoom.academicYearId), eq(academicYear.isActive, true)),
          )
          .orderBy(asc(classRoom.level), asc(classRoom.name));

        const st = dailyAttendance.status;
        const nStatus = (v: string) => sql<number>`count(*) filter (where ${st} = ${v})::int`;
        const counts = await tx
          .select({
            classId: enrollment.classId,
            total: sql<number>`count(*)::int`,
            present: nStatus('present'),
            late: nStatus('late'),
            excused: nStatus('excused'),
            sick: nStatus('sick'),
            absent: nStatus('absent'),
            notYet: sql<number>`count(*) filter (where ${st} is null)::int`,
          })
          .from(enrollment)
          .innerJoin(
            academicYear,
            and(eq(academicYear.id, enrollment.academicYearId), eq(academicYear.isActive, true)),
          )
          .innerJoin(student, eq(student.id, enrollment.studentId))
          .leftJoin(
            dailyAttendance,
            and(eq(dailyAttendance.studentId, student.id), eq(dailyAttendance.date, date)),
          )
          .where(and(isNull(student.deletedAt), eq(student.status, 'active')))
          .groupBy(enrollment.classId);
        const countOf = new Map(counts.map((c) => [c.classId, c]));

        const day = teaching ? await examDay(tx, date) : null;
        const runningAll = teaching
          ? await tx
              .select({
                classId: scheduleEntry.classId,
                subjectName: subject.name,
                periodNumber: lessonPeriod.number,
                startsAt: lessonPeriod.startsAt,
                endsAt: lessonPeriod.endsAt,
              })
              .from(scheduleEntry)
              .innerJoin(
                academicYear,
                and(eq(academicYear.id, scheduleEntry.academicYearId), eq(academicYear.isActive, true)),
              )
              .innerJoin(subject, eq(subject.id, scheduleEntry.subjectId))
              .innerJoin(lessonPeriod, eq(lessonPeriod.id, scheduleEntry.periodId))
              .where(
                and(
                  eq(scheduleEntry.weekday, weekday),
                  scheduleAppliesOn(date),
                  lte(lessonPeriod.startsAt, time),
                  gt(lessonPeriod.endsAt, time),
                ),
              )
              .orderBy(asc(subject.name))
          : [];
        const running = runningAll.filter((r) => day?.keeps(r) ?? true);
        const lessonOf = new Map<string, { subjectName: string; periodNumber: number }>();
        for (const r of running) if (!lessonOf.has(r.classId)) lessonOf.set(r.classId, r);

        const unfilledOf = new Map<string, number>();
        if (teaching)
          for (const c of await unfilledCells(tx, date, time))
            unfilledOf.set(c.classId, (unfilledOf.get(c.classId) ?? 0) + 1);

        const empty = { total: 0, present: 0, late: 0, excused: 0, sick: 0, absent: 0, notYet: 0 };
        const classes = rooms.map((r) => {
          const { classId: _, ...c } = countOf.get(r.id) ?? { classId: r.id, ...empty };
          const l = lessonOf.get(r.id);
          return {
            ...r,
            ...c,
            lesson: l ? { subjectName: l.subjectName, periodNumber: l.periodNumber } : null,
            unfilled: unfilledOf.get(r.id) ?? 0,
          };
        });
        return { date, time, closed, classes };
      }),
  );

  app.get(
    '/v1/live/events',
    {
      onRequest: [requireTenant],
      schema: {
        tags: tag,
        summary: 'Aliran tap gerbang terbaru',
        description:
          'Anggota sekolah mana pun boleh memanggil, tetapi peristiwa hanya diisi bila modul `attendance` aktif dan ' +
          'pengguna punya `attendance:read`; selain itu `events` kosong. Sumber: tap gerbang hari ini (zona waktu sekolah); ' +
          '`kind` `arrival` (tap masuk) atau `departure` (tap pulang), urut waktu naik. `after` (ISO) = hanya tap ' +
          'setelahnya (eksklusif); tanpa `after` dikembalikan tap 10 menit terakhir (maksimal `limit`, yang terbaru). ' +
          '`limit` 1-50, bawaan 20. `cursor` = waktu tap terbesar yang dikembalikan, atau `after` (atau sekarang) bila ' +
          'kosong; kirim kembali sebagai `after` pada panggilan berikutnya. `studentName` hanya diisi bila pengguna punya ' +
          '`attendance:read` (selalu terpenuhi di sini); tampilan peta sebaiknya mengabaikan nama dan hanya memakai ' +
          '`className`. Kueri dibatasi ke hari ini sehingga aman dipanggil tiap beberapa detik.',
        headers: schoolHeader,
        querystring: z.object({
          after: z.iso.datetime({ offset: true }).optional(),
          limit: z.coerce.number().int().min(1).max(50).default(20),
        }),
        response: { 200: eventsSchema, ...guarded },
      },
    },
    async (request) => {
      const ctx = request.ctx as TenantContext;
      const { after, limit } = request.query;
      const now = new Date();
      const afterAt = after ? new Date(after) : null;
      const cursorFallback = (afterAt ?? now).toISOString();
      return tenant(request, async (tx) => {
        if (!(await activeModules(tx)).has('attendance') || !ctx.permissions.has('attendance:read')) {
          return { events: [], cursor: cursorFallback };
        }
        const dayStart = startOfJakartaDay(jakarta(now).date);
        const since = afterAt
          ? laterOf(afterAt, dayStart)
          : laterOf(new Date(now.getTime() - FIRST_LOAD_MS), dayStart);
        // Dengan `after` ambil yang paling awal agar kursor tidak melompati peristiwa; tanpa `after`, yang terbaru.
        const rows = await tx
          .select({
            id: tapEvent.id,
            direction: tapEvent.direction,
            at: tapEvent.at,
            studentId: tapEvent.studentId,
            studentName: student.name,
          })
          .from(tapEvent)
          .innerJoin(student, eq(student.id, tapEvent.studentId))
          .where(
            afterAt && afterAt.getTime() >= dayStart.getTime()
              ? gt(tapEvent.at, since)
              : gte(tapEvent.at, since),
          )
          .orderBy(afterAt ? asc(tapEvent.at) : desc(tapEvent.at), asc(tapEvent.id))
          .limit(limit);
        if (!afterAt) rows.reverse();

        const studentIds = [...new Set(rows.map((r) => r.studentId))];
        const classes = studentIds.length
          ? await tx
              .select({ studentId: enrollment.studentId, className: classRoom.name })
              .from(enrollment)
              .innerJoin(
                academicYear,
                and(eq(academicYear.id, enrollment.academicYearId), eq(academicYear.isActive, true)),
              )
              .innerJoin(classRoom, eq(classRoom.id, enrollment.classId))
              .where(inArray(enrollment.studentId, studentIds))
          : [];
        const classOf = new Map(classes.map((c) => [c.studentId, c.className]));
        const events = rows.map((r) => ({
          id: r.id,
          kind: (r.direction === 'in' ? 'arrival' : 'departure') as 'arrival' | 'departure',
          at: r.at.toISOString(),
          className: classOf.get(r.studentId) ?? null,
          studentName: r.studentName,
        }));
        const last = rows.reduce<Date | null>((m, r) => (!m || r.at > m ? r.at : m), null);
        return { events, cursor: last ? last.toISOString() : cursorFallback };
      });
    },
  );
}
