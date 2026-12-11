import { resolveInterimLayout } from '@edusync/contracts';
import {
  and,
  assessment,
  eq,
  gradeComponent,
  inArray,
  isNull,
  refSubjectGroup,
  score,
  student,
  subject,
  type Tx,
} from '@edusync/db';
import { HttpError } from './http-error';
import { type ClassContext, subjectsOf } from './report-card-lib';
import { fillTitle, type InterimTemplate } from './report-interim-template';

export interface InterimGroup {
  label: string | null;
  section: string | null;
  subjects: { id: string; name: string }[];
}

export interface InterimScore {
  studentId: string;
  subjectId: string;
  componentId: string;
  percent: number;
}

/** Rata-rata bulat; null bila tak ada angka. */
const meanRound = (xs: number[]) =>
  xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;

/** Satu sel per komponen kolom: rata-rata persen skor pada komponen itu, dibulatkan; null bila tak ada skor. */
export function interimCells(
  scores: Pick<InterimScore, 'componentId' | 'percent'>[],
  componentIds: string[],
) {
  return componentIds.map((id) =>
    meanRound(scores.filter((s) => s.componentId === id).map((s) => s.percent)),
  );
}

/**
 * Kelompokkan mapel menurut `ref_subject_group.sort` (urutan mapel dalam kelompok dipertahankan); mapel tanpa kelompok
 * di akhir dengan label null. Bila tak satu pun mapel berkelompok, hasilnya satu kelompok tanpa judul.
 */
export function groupInterimSubjects(
  subjects: { id: string; name: string }[],
  groupOf: Map<string, { label: string; section: string | null; sort: number }>,
): InterimGroup[] {
  const byLabel = new Map<string, InterimGroup & { sort: number }>();
  const rest: InterimGroup = { label: null, section: null, subjects: [] };
  for (const s of subjects) {
    const g = groupOf.get(s.id);
    if (!g) rest.subjects.push(s);
    else {
      const cur = byLabel.get(g.label) ?? { label: g.label, section: g.section, sort: g.sort, subjects: [] };
      cur.subjects.push(s);
      byLabel.set(g.label, cur);
    }
  }
  const groups = [...byLabel.values()].sort((a, b) => a.sort - b.sort).map(({ sort, ...g }) => g);
  return rest.subjects.length ? [...groups, rest] : groups;
}

/** Komponen kolom harus milik sekolah ini (RLS); selain itu 400 `invalid_reference`. Mengembalikan nama per id. */
export async function requireComponents(tx: Tx, ids: string[]) {
  const unique = [...new Set(ids)];
  const rows = unique.length
    ? await tx
        .select({ id: gradeComponent.id, name: gradeComponent.name })
        .from(gradeComponent)
        .where(inArray(gradeComponent.id, unique))
    : [];
  if (rows.length !== unique.length) {
    throw new HttpError(400, 'invalid_reference', 'Komponen penilaian tidak ditemukan.');
  }
  return new Map(rows.map((r) => [r.id, r.name]));
}

/** Rapor sementara satu kelas menurut templat sekolah. */
export async function buildInterim(tx: Tx, c: ClassContext, tpl: InterimTemplate) {
  const columnIds = tpl.columns.map((x) => x.componentId);
  const names = new Map(
    (
      await tx
        .select({ id: gradeComponent.id, name: gradeComponent.name })
        .from(gradeComponent)
        .where(inArray(gradeComponent.id, columnIds))
    ).map((r) => [r.id, r.name]),
  );
  const [groupRows, scoreRows, nisnRows] = await Promise.all([
    c.subjects.length
      ? tx
          .select({
            subjectId: subject.id,
            label: refSubjectGroup.labelId,
            section: refSubjectGroup.reportSection,
            sort: refSubjectGroup.sort,
          })
          .from(subject)
          .innerJoin(refSubjectGroup, eq(refSubjectGroup.key, subject.subjectGroup))
          .where(
            inArray(
              subject.id,
              c.subjects.map((s) => s.id),
            ),
          )
      : [],
    c.roster.length
      ? tx
          .select({
            studentId: score.studentId,
            subjectId: assessment.subjectId,
            componentId: assessment.componentId,
            value: score.value,
            maxScore: assessment.maxScore,
          })
          .from(score)
          .innerJoin(assessment, eq(assessment.id, score.assessmentId))
          .where(
            and(
              eq(assessment.semesterId, c.sem.id),
              eq(assessment.classId, c.cls.id),
              isNull(assessment.purpose),
              inArray(assessment.componentId, columnIds),
              inArray(
                score.studentId,
                c.roster.map((s) => s.id),
              ),
            ),
          )
      : [],
    c.roster.length
      ? tx
          .select({ id: student.id, nisn: student.nisn })
          .from(student)
          .where(
            inArray(
              student.id,
              c.roster.map((s) => s.id),
            ),
          )
      : [],
  ]);
  const nisn = new Map(nisnRows.map((s) => [s.id, s.nisn]));
  // Mapel gabungan rapor: skor mapel anggota dihitung ke baris wakil.
  const repOf = new Map<string, string>();
  for (const [rep, members] of c.reportMembers ?? []) for (const m of members) repOf.set(m.id, rep);
  const scores = new Map<string, InterimScore[]>();
  for (const r of scoreRows) {
    if (r.value === null || r.maxScore <= 0) continue;
    const subjectId = repOf.get(r.subjectId) ?? r.subjectId;
    const key = `${r.studentId}|${subjectId}`;
    const list = scores.get(key) ?? [];
    list.push({
      studentId: r.studentId,
      subjectId,
      componentId: r.componentId,
      percent: (r.value / r.maxScore) * 100,
    });
    scores.set(key, list);
  }
  const groupOf = new Map(groupRows.map((g) => [g.subjectId, g]));
  return {
    titles: tpl.titles.map((t) => fillTitle(t, c.yearName, c.sem.name)),
    showGroupHeadings: tpl.showGroupHeadings,
    layout: resolveInterimLayout(tpl.layout, tpl.layout ? undefined : tpl.signatures),
    place: tpl.place || c.reportSettings.city,
    principal: c.reportSettings.principalName
      ? { name: c.reportSettings.principalName, nip: c.reportSettings.principalNip }
      : null,
    columns: tpl.columns.map((x) => ({
      componentId: x.componentId,
      heading: x.heading || names.get(x.componentId) || '',
    })),
    groups: groupInterimSubjects(c.subjects, groupOf),
    students: c.roster.map((s) => ({
      id: s.id,
      name: s.name,
      nis: s.nis,
      nisn: nisn.get(s.id) ?? null,
      rows: subjectsOf(c, s.id).map((sub) => ({
        subjectId: sub.id,
        cells: interimCells(scores.get(`${s.id}|${sub.id}`) ?? [], columnIds),
      })),
    })),
  };
}
