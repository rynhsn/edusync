import {
  and,
  asc,
  assessment,
  type classRoom,
  curriculumSubjectAllocation,
  eq,
  exam,
  examAttempt,
  inArray,
  isNull,
  or,
  sql,
  subject,
  type Tx,
  teacher,
  teachingAssignment,
} from '@edusync/db';
import { loadGradingConfig } from './grading-config-lib';
import { assessedSubjects, notCountedComponentIds } from './grading-lib';

type ClassRow = typeof classRoom.$inferSelect;

export interface ReadinessSubject {
  subjectId: string;
  name: string;
  teacherName: string | null;
  /** Pengampu punya akun anggota (tanpa akun guru tidak bisa mengisi nilai). */
  teacherLinked: boolean;
  /** Mapel punya penilaian yang dihitung ke nilai akhir; tanpa itu mapel tidak muncul di rapor. */
  assessed: boolean;
}

export interface ReadinessExam {
  examId: string;
  title: string;
  subjectName: string;
  submitted: number;
}

/**
 * Daftar cek kesiapan rapor satu kelas pada satu semester. Mapel yang diharapkan = alokasi kurikulum tingkat/program kelas
 * ∪ pengampu kelas ∪ mapel yang sudah dinilai. Ujian = ujian semester itu untuk kelas ini yang sudah dikerjakan tetapi
 * hasilnya belum dikirim ke nilai kelas ini.
 */
export async function reportReadiness(tx: Tx, semesterId: string, cls: ClassRow) {
  const cfg = await loadGradingConfig(tx, semesterId);
  const a = curriculumSubjectAllocation;
  const [allocated, assigned, assessed] = await Promise.all([
    tx
      .select({ subjectId: a.subjectId })
      .from(a)
      .where(
        and(
          eq(a.academicYearId, cls.academicYearId),
          eq(a.levelCode, cls.level),
          cls.programId ? or(isNull(a.programId), eq(a.programId, cls.programId)) : isNull(a.programId),
        ),
      ),
    tx
      .select({
        subjectId: teachingAssignment.subjectId,
        teacherName: teacher.fullName,
        memberId: teacher.memberId,
      })
      .from(teachingAssignment)
      .leftJoin(teacher, eq(teacher.id, teachingAssignment.teacherId))
      .where(eq(teachingAssignment.classId, cls.id)),
    assessedSubjects(tx, semesterId, cls.id, notCountedComponentIds(cfg.components)),
  ]);

  const ids = [
    ...new Set(
      [...allocated, ...assigned, ...assessed.map((s) => ({ subjectId: s.id }))].map((r) => r.subjectId),
    ),
  ];
  const names = ids.length
    ? await tx
        .select({ id: subject.id, name: subject.name })
        .from(subject)
        .where(inArray(subject.id, ids))
        .orderBy(asc(subject.sortOrder), asc(subject.name))
    : [];
  const done = new Set(assessed.map((s) => s.id));
  const subjects: ReadinessSubject[] = names.map((s) => {
    const t = assigned.find((x) => x.subjectId === s.id);
    return {
      subjectId: s.id,
      name: s.name,
      teacherName: t?.teacherName ?? null,
      teacherLinked: Boolean(t?.memberId),
      assessed: done.has(s.id),
    };
  });

  const candidates = await tx
    .select({ id: exam.id, title: exam.title, subjectName: subject.name })
    .from(exam)
    .innerJoin(subject, eq(subject.id, exam.subjectId))
    .where(and(eq(exam.semesterId, semesterId), sql`${exam.classIds} @> ${JSON.stringify([cls.id])}::jsonb`));
  const exams: ReadinessExam[] = [];
  if (candidates.length) {
    const cIds = candidates.map((c) => c.id);
    const [pushed, attempts] = await Promise.all([
      tx
        .selectDistinct({ examId: assessment.examId })
        .from(assessment)
        .where(and(eq(assessment.classId, cls.id), inArray(assessment.examId, cIds))),
      tx
        .select({ examId: examAttempt.examId, n: sql<number>`count(*)::int` })
        .from(examAttempt)
        .where(and(inArray(examAttempt.examId, cIds), sql`${examAttempt.submittedAt} is not null`))
        .groupBy(examAttempt.examId),
    ]);
    const pushedIds = new Set(pushed.map((p) => p.examId));
    for (const c of candidates) {
      const submitted = attempts.find((x) => x.examId === c.id)?.n ?? 0;
      if (submitted > 0 && !pushedIds.has(c.id)) {
        exams.push({ examId: c.id, title: c.title, subjectName: c.subjectName, submitted });
      }
    }
    exams.sort((x, y) => x.subjectName.localeCompare(y.subjectName));
  }

  return { subjects, exams };
}
