import {
  academicYear,
  and,
  calendarEvent,
  classRoom,
  enrollment,
  eq,
  exam,
  gte,
  lessonPeriod,
  lte,
  sql,
  subject,
  type Tx,
} from '@edusync/db';
import { HttpError } from './http-error';

/*
 * Masa ujian: acara kalender tipe `exam`. Bila `schedule_mode` terisi, jadwal pelajaran kelas yang tercakup disesuaikan pada
 * tanggal-tanggal masa itu; `late_after`/`departure_from` mengganti jam absensi gerbang. Jam dibandingkan sebagai teks HH:MM.
 */

export type ExamPeriod = typeof calendarEvent.$inferSelect;
export interface ClassInfo {
  id: string;
  programId: string | null;
  level: string;
}

/** Masa ujian yang berlaku pada tanggal itu (semua cakupan). */
export function examPeriodsOn(tx: Tx, date: string): Promise<ExamPeriod[]> {
  return tx
    .select()
    .from(calendarEvent)
    .where(
      and(eq(calendarEvent.type, 'exam'), lte(calendarEvent.startsOn, date), gte(calendarEvent.endsOn, date)),
    );
}

/** Apakah kelas termasuk cakupan masa ujian. */
export function covers(
  p: Pick<ExamPeriod, 'scope' | 'classId' | 'programId' | 'level'>,
  c: ClassInfo,
): boolean {
  if (p.scope === 'school') return true;
  if (p.scope === 'class') return p.classId === c.id;
  if (p.scope === 'program') return p.programId === c.programId;
  return p.level === c.level;
}

/** HH:MM + menit -> HH:MM (dipotong di 23:59). */
export function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const t = Math.min(23 * 60 + 59, (h as number) * 60 + (m as number) + minutes);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

/** Dua rentang [a1,a2) dan [b1,b2) beririsan. */
export const overlaps = (a1: string, a2: string, b1: string, b2: string) => a1 < b2 && b1 < a2;

export interface ExamSlot {
  examId: string;
  title: string;
  subjectName: string;
  /** Label jadwal (nama di kartu peserta) bila ada. */
  label: string | null;
  mode: 'cbt' | 'paper' | 'both';
  classIds: string[];
  startsAt: string;
  endsAt: string;
}

/** Ujian siap (`ready`) yang terjadwal pada tanggal itu, dengan jam mulai dan selesai. Urut jam mulai. */
export async function examsOn(tx: Tx, date: string): Promise<ExamSlot[]> {
  const rows = await tx
    .select({
      id: exam.id,
      title: exam.title,
      label: exam.scheduleLabel,
      mode: exam.mode,
      classIds: exam.classIds,
      startTime: exam.startTime,
      duration: exam.durationMinutes,
      subjectName: subject.name,
    })
    .from(exam)
    .innerJoin(subject, eq(subject.id, exam.subjectId))
    .where(and(eq(exam.examDate, date), eq(exam.status, 'ready'), sql`${exam.startTime} is not null`));
  return rows
    .filter((r) => r.startTime && r.duration)
    .map((r) => ({
      examId: r.id,
      title: r.title,
      subjectName: r.subjectName,
      label: r.label,
      mode: r.mode,
      classIds: r.classIds,
      startsAt: r.startTime as string,
      endsAt: addMinutes(r.startTime as string, r.duration as number),
    }))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/** Kelas tahun ajaran aktif (id, jurusan, tingkat). */
export function activeClasses(tx: Tx): Promise<ClassInfo[]> {
  return tx
    .select({ id: classRoom.id, programId: classRoom.programId, level: classRoom.level })
    .from(classRoom)
    .innerJoin(
      academicYear,
      and(eq(academicYear.id, classRoom.academicYearId), eq(academicYear.isActive, true)),
    );
}

export interface ExamDay {
  /** Masa ujian yang berlaku (termasuk yang hanya penanda). */
  periods: ExamPeriod[];
  exams: ExamSlot[];
  /** Mode jadwal per kelas; `replace` mengalahkan `overlap`. Kelas tanpa entri = jadwal biasa. */
  modeByClass: Map<string, 'replace' | 'overlap'>;
  /** Apakah sel jadwal pelajaran tetap berjalan (false = digantikan ujian). */
  keeps: (row: { classId: string; startsAt: string; endsAt: string }) => boolean;
}

/** Keadaan masa ujian pada satu tanggal. Tanpa masa ujian ber-`schedule_mode`, `keeps` selalu true (perilaku lama). */
export async function examDay(tx: Tx, date: string): Promise<ExamDay> {
  const periods = await examPeriodsOn(tx, date);
  const active = periods.filter((p) => p.scheduleMode);
  const exams = active.length ? await examsOn(tx, date) : [];
  const modeByClass = new Map<string, 'replace' | 'overlap'>();
  if (active.length) {
    for (const c of await activeClasses(tx)) {
      for (const p of active) {
        if (!covers(p, c)) continue;
        if (p.scheduleMode === 'replace' || !modeByClass.has(c.id))
          modeByClass.set(c.id, p.scheduleMode as 'replace' | 'overlap');
      }
    }
  }
  const keeps = (row: { classId: string; startsAt: string; endsAt: string }) => {
    const mode = modeByClass.get(row.classId);
    if (!mode) return true;
    if (mode === 'replace') return false;
    return !exams.some(
      (e) => e.classIds.includes(row.classId) && overlaps(row.startsAt, row.endsAt, e.startsAt, e.endsAt),
    );
  };
  return { periods, exams, modeByClass, keeps };
}

/**
 * Jam absensi gerbang untuk satu siswa pada tanggal itu: masa ujian yang mencakup kelasnya dan mengisi `late_after`/`departure_from`
 * menggantikan nilai kebijakan sekolah (yang lebih awal mulai menang bila beberapa masa beririsan).
 */
export async function gateTimesFor(
  tx: Tx,
  studentId: string,
  date: string,
  base: { lateAfter: string; departureFrom: string },
): Promise<{ lateAfter: string; departureFrom: string }> {
  const periods = (await examPeriodsOn(tx, date)).filter((p) => p.lateAfter || p.departureFrom);
  if (!periods.length) return base;
  const classes = await tx
    .select({ id: classRoom.id, programId: classRoom.programId, level: classRoom.level })
    .from(enrollment)
    .innerJoin(classRoom, eq(classRoom.id, enrollment.classId))
    .innerJoin(
      academicYear,
      and(eq(academicYear.id, classRoom.academicYearId), eq(academicYear.isActive, true)),
    )
    .where(eq(enrollment.studentId, studentId));
  const hit = periods
    .filter((p) => classes.some((c) => covers(p, c)))
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn))[0];
  return hit
    ? { lateAfter: hit.lateAfter ?? base.lateAfter, departureFrom: hit.departureFrom ?? base.departureFrom }
    : base;
}

/** Tolak (409 `replaced_by_exam`) bila sel jadwal itu digantikan ujian pada tanggal itu. */
export async function assertNotReplaced(tx: Tx, entry: { classId: string; periodId: string }, date: string) {
  const [p] = await tx
    .select({ startsAt: lessonPeriod.startsAt, endsAt: lessonPeriod.endsAt })
    .from(lessonPeriod)
    .where(eq(lessonPeriod.id, entry.periodId));
  if (p && !(await examDay(tx, date)).keeps({ classId: entry.classId, ...p })) {
    throw new HttpError(
      409,
      'replaced_by_exam',
      'Jam pelajaran ini digantikan jadwal ujian pada tanggal itu.',
    );
  }
}

/** Kelas-kelas (id) yang tercakup sebuah masa ujian. */
export async function classesCovered(tx: Tx, p: ExamPeriod, classIds?: string[]): Promise<string[]> {
  const all = await activeClasses(tx);
  return all.filter((c) => (!classIds || classIds.includes(c.id)) && covers(p, c)).map((c) => c.id);
}
