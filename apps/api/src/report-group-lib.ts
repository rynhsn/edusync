import { mergeReportGroups, type PredicateSettings, type ReportGroupInfo } from '@edusync/contracts';
import { and, curriculumSubjectAllocation, eq, isNull, or, type Tx } from '@edusync/db';

import type { StudentGrade } from './grading-lib';
import { type SubjectTakers, takes } from './subject-roster-lib';

/** Label gabungan rapor per mapel untuk tingkat dan program satu rombel (baris khusus program menang atas baris semua program). */
export async function loadReportGroups(
  tx: Tx,
  cls: { academicYearId: string; level: string | null; programId: string | null },
): Promise<Map<string, ReportGroupInfo>> {
  const out = new Map<string, ReportGroupInfo>();
  if (!cls.level) return out;
  const t = curriculumSubjectAllocation;
  const rows = await tx
    .select({
      subjectId: t.subjectId,
      programId: t.programId,
      label: t.reportGroup,
      weeklyPeriods: t.weeklyPeriods,
    })
    .from(t)
    .where(
      and(
        eq(t.academicYearId, cls.academicYearId),
        eq(t.levelCode, cls.level),
        cls.programId ? or(isNull(t.programId), eq(t.programId, cls.programId)) : isNull(t.programId),
      ),
    );
  // Baris semua program (null) lebih dulu supaya baris program menimpanya.
  for (const r of rows.sort((a, b) => Number(!!a.programId) - Number(!!b.programId))) {
    if (r.label) out.set(r.subjectId, { label: r.label, weeklyPeriods: r.weeklyPeriods });
  }
  return out;
}

/**
 * Gabungkan mapel berlabel sama pada daftar mapel, nilai, pengambil, dan KKM satu kelas (wakil = anggota pertama). Tanpa label
 * hasilnya persis masukan. Murid mengambil baris gabungan bila mengambil salah satu anggota.
 */
export function applyReportGroups(
  groups: ReadonlyMap<string, ReportGroupInfo>,
  p: {
    subjects: { id: string; name: string }[];
    grades: Map<string, Map<string, StudentGrade>>;
    takers: SubjectTakers | null;
    studentIds: string[];
    kkmOf: (subjectId: string) => number;
    settings: PredicateSettings;
  },
) {
  const repOf = new Map<string, string>();
  if (!p.subjects.some((s) => groups.has(s.id))) return { ...p, repOf };
  const rows = (ids: { id: string; name: string }[], studentId?: string) =>
    ids.map((s) => {
      const g = studentId ? p.grades.get(s.id)?.get(studentId) : undefined;
      return { ...s, final: g?.final ?? null, kkm: p.kkmOf(s.id), predicate: g?.predicate ?? null };
    });
  const merged = mergeReportGroups(rows(p.subjects), groups, p.settings);
  const kkms = new Map(merged.map((r) => [r.id, r.kkm]));
  const grades = new Map(p.grades);
  const takers = p.takers ? new Map(p.takers) : null;
  const byLabel = new Map<string, { id: string; name: string }[]>();
  for (const s of p.subjects) {
    const label = groups.get(s.id)?.label;
    if (label) byLabel.set(label, [...(byLabel.get(label) ?? []), s]);
  }
  for (const members of byLabel.values()) {
    const rep = (members[0] as { id: string }).id;
    const byStudent = new Map<string, StudentGrade>();
    for (const studentId of p.studentIds) {
      const taking = members.filter((m) => takes(p.takers, m.id, studentId));
      const row = taking.length
        ? mergeReportGroups(rows(taking, studentId), groups, p.settings)[0]
        : undefined;
      if (row)
        byStudent.set(studentId, { perComponent: [], final: row.final, predicate: row.predicate ?? null });
    }
    grades.set(rep, byStudent);
    for (const m of members) repOf.set(m.id, rep);
    if (takers) {
      const sets = members.map((m) => p.takers?.get(m.id));
      if (sets.includes(undefined)) takers.delete(rep);
      else takers.set(rep, new Set(sets.flatMap((s) => [...(s as Set<string>)])));
    }
  }
  return {
    subjects: merged.map(({ id, name }) => ({ id, name })),
    grades,
    takers,
    studentIds: p.studentIds,
    kkmOf: (id: string) => kkms.get(id) ?? p.kkmOf(id),
    settings: p.settings,
    repOf,
  };
}
