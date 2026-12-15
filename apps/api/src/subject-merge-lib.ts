import { phaseForLevelCode } from '@edusync/contracts';
import {
  achievementCriteria,
  and,
  assessment,
  classRoom,
  classSubjectParticipation,
  eq,
  inArray,
  learningFlow,
  learningOutcome,
  learningPlan,
  learningSupport,
  notInArray,
  reportCard,
  reportSubjectNarrative,
  scheduleEntry,
  sql,
  studentObjectiveAchievement,
  subject,
  type Tx,
  teachingAssignment,
  teachingAssignmentCoTeacher,
} from '@edusync/db';
import { recordTeachingChange } from './assignment-history-lib';
import { HttpError } from './http-error';

/**
 * Gabungkan beberapa mapel (sebaran, mis. Sistem Komputer, Pemrograman Dasar) menjadi satu mapel (mis. Dasar-Dasar TJKT)
 * untuk kelas terpilih, memakai pola pengampu bersama: penilaian pindah dengan label Bagian = nama mapel asal, guru mapel
 * asal menjadi pengampu bersama, dan CP/TP/ATP/KKTP/modul ajar mapel asal pada fase/tingkat kelas itu ikut pindah agar TP
 * menjadi satu kesatuan (TP penilaian wajib milik mapel penilaian). Ujian, bank soal, alokasi JP, dan riwayat penugasan
 * tidak diubah.
 */
export interface MergeInput {
  targetSubjectId: string;
  sourceSubjectIds: string[];
  classIds: string[];
}

export interface MergeBlocker {
  code: 'report_final' | 'assessment_locked' | 'narrative_conflict' | 'curriculum_shared';
  detail: string;
}

export interface MergeCounts {
  classes: number;
  assignmentsMoved: number;
  coTeachers: number;
  assessments: number;
  scheduleEntries: number;
  outcomes: number;
  flows: number;
  criteria: number;
  plans: number;
  other: number;
}

interface Plan {
  target: { id: string; name: string };
  sources: { id: string; name: string }[];
  classes: { id: string; name: string; level: string }[];
  levels: string[];
  phases: string[];
}

const PART_MAX = 80;

async function loadPlan(tx: Tx, input: MergeInput): Promise<Plan> {
  const sourceIds = [...new Set(input.sourceSubjectIds)];
  const classIds = [...new Set(input.classIds)];
  if (sourceIds.includes(input.targetSubjectId)) {
    throw new HttpError(400, 'target_in_sources', 'Mapel tujuan tidak boleh termasuk mapel asal.');
  }
  const subjects = await tx
    .select({ id: subject.id, name: subject.name })
    .from(subject)
    .where(inArray(subject.id, [input.targetSubjectId, ...sourceIds]));
  const target = subjects.find((s) => s.id === input.targetSubjectId);
  // Urutan mapel asal mengikuti permintaan: guru mapel asal pertama menjadi guru utama bila tujuan belum punya.
  const sources = sourceIds.map((id) => subjects.find((s) => s.id === id));
  const classes = await tx
    .select({ id: classRoom.id, name: classRoom.name, level: classRoom.level })
    .from(classRoom)
    .where(inArray(classRoom.id, classIds));
  if (!target || sources.some((s) => !s) || classes.length !== classIds.length) {
    throw new HttpError(400, 'invalid_reference', 'Mapel atau kelas tidak ditemukan.');
  }
  const levels = [...new Set(classes.map((c) => c.level))];
  const phases = [
    ...new Set(levels.map((l) => phaseForLevelCode(l)).filter((p): p is NonNullable<typeof p> => !!p)),
  ];
  return { target, sources: sources as { id: string; name: string }[], classes, levels, phases };
}

async function blockers(tx: Tx, p: Plan): Promise<MergeBlocker[]> {
  const out: MergeBlocker[] = [];
  const classIds = p.classes.map((c) => c.id);
  const sourceIds = p.sources.map((s) => s.id);
  const className = (id: string) => p.classes.find((c) => c.id === id)?.name ?? id;

  const finals = await tx
    .selectDistinct({ classId: reportCard.classId })
    .from(reportCard)
    .where(and(inArray(reportCard.classId, classIds), eq(reportCard.status, 'final')));
  if (finals.length > 0) {
    out.push({ code: 'report_final', detail: finals.map((f) => className(f.classId)).join(', ') });
  }

  const [locked] = await tx
    .select({ n: sql<number>`count(*)::int` })
    .from(assessment)
    .where(
      and(
        inArray(assessment.classId, classIds),
        inArray(assessment.subjectId, sourceIds),
        sql`${assessment.lockedAt} is not null`,
      ),
    );
  if ((locked?.n ?? 0) > 0) out.push({ code: 'assessment_locked', detail: `${locked?.n} penilaian` });

  // Satu deskripsi rapor per (semester, murid, mapel): lebih dari satu calon untuk mapel tujuan tidak bisa digabung otomatis.
  const clash = await tx
    .select({ n: sql<number>`count(*)::int` })
    .from(reportSubjectNarrative)
    .where(
      and(
        inArray(reportSubjectNarrative.classId, classIds),
        inArray(reportSubjectNarrative.subjectId, [p.target.id, ...sourceIds]),
      ),
    )
    .groupBy(reportSubjectNarrative.semesterId, reportSubjectNarrative.studentId)
    .having(sql`count(*) > 1`);
  if (clash.length > 0) out.push({ code: 'narrative_conflict', detail: `${clash.length} murid` });

  // CP/TP mapel asal pindah per fase/tingkat; kelas lain yang masih memakai mapel asal di fase/tingkat itu akan kehilangan TP.
  const others = await tx
    .select({ name: classRoom.name, level: classRoom.level, subjectName: subject.name })
    .from(teachingAssignment)
    .innerJoin(classRoom, eq(classRoom.id, teachingAssignment.classId))
    .innerJoin(subject, eq(subject.id, teachingAssignment.subjectId))
    .where(
      and(inArray(teachingAssignment.subjectId, sourceIds), notInArray(teachingAssignment.classId, classIds)),
    );
  const shared = others.filter(
    (o) => p.levels.includes(o.level) || p.phases.includes(phaseForLevelCode(o.level) ?? ''),
  );
  if (shared.length > 0) {
    out.push({
      code: 'curriculum_shared',
      detail: shared.map((o) => `${o.name} ${o.subjectName}`).join(', '),
    });
  }
  return out;
}

/** Ringkasan sebelum dijalankan: apa yang akan pindah dan apa yang menghalangi. */
export async function previewMerge(tx: Tx, input: MergeInput) {
  const p = await loadPlan(tx, input);
  const classIds = p.classes.map((c) => c.id);
  const sourceIds = p.sources.map((s) => s.id);
  const n = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
  const c = sql<number>`count(*)::int`;
  const curriculumOutcome = and(
    inArray(learningOutcome.subjectId, sourceIds),
    inArray(learningOutcome.phase, p.phases.length ? p.phases : ['-']),
  );
  return {
    target: p.target,
    sources: p.sources,
    classes: p.classes.map(({ id, name }) => ({ id, name })),
    blockers: await blockers(tx, p),
    counts: {
      assignments: await n(
        tx
          .select({ n: c })
          .from(teachingAssignment)
          .where(
            and(
              inArray(teachingAssignment.classId, classIds),
              inArray(teachingAssignment.subjectId, sourceIds),
            ),
          ),
      ),
      assessments: await n(
        tx
          .select({ n: c })
          .from(assessment)
          .where(and(inArray(assessment.classId, classIds), inArray(assessment.subjectId, sourceIds))),
      ),
      scheduleEntries: await n(
        tx
          .select({ n: c })
          .from(scheduleEntry)
          .where(and(inArray(scheduleEntry.classId, classIds), inArray(scheduleEntry.subjectId, sourceIds))),
      ),
      outcomes: await n(tx.select({ n: c }).from(learningOutcome).where(curriculumOutcome)),
      flows: await n(
        tx
          .select({ n: c })
          .from(learningFlow)
          .where(and(inArray(learningFlow.subjectId, sourceIds), inArray(learningFlow.levelCode, p.levels))),
      ),
    },
  };
}

/** Jalankan penggabungan dalam transaksi pemanggil. 409 `merge_blocked` bila ada penghalang. */
export async function runMerge(
  tx: Tx,
  input: MergeInput,
  actor: { schoolId: string; userId: string },
): Promise<MergeCounts> {
  const p = await loadPlan(tx, input);
  const blocked = await blockers(tx, p);
  if (blocked.length > 0) {
    throw new HttpError(
      409,
      'merge_blocked',
      `Penggabungan tidak dapat dijalankan: ${blocked.map((b) => `${b.code} (${b.detail})`).join('; ')}.`,
    );
  }
  const T = p.target.id;
  const classIds = p.classes.map((c) => c.id);
  const sourceIds = p.sources.map((s) => s.id);
  const counts: MergeCounts = {
    classes: 0,
    assignmentsMoved: 0,
    coTeachers: 0,
    assessments: 0,
    scheduleEntries: 0,
    outcomes: 0,
    flows: 0,
    criteria: 0,
    plans: 0,
    other: 0,
  };

  for (const cls of p.classes) {
    const assigns = await tx
      .select()
      .from(teachingAssignment)
      .where(
        and(eq(teachingAssignment.classId, cls.id), inArray(teachingAssignment.subjectId, [T, ...sourceIds])),
      );
    const cos = await tx
      .select()
      .from(teachingAssignmentCoTeacher)
      .where(
        and(
          eq(teachingAssignmentCoTeacher.classId, cls.id),
          inArray(teachingAssignmentCoTeacher.subjectId, [T, ...sourceIds]),
        ),
      );
    const srcAssigns = p.sources
      .map((s) => assigns.find((a) => a.subjectId === s.id))
      .filter((a): a is (typeof assigns)[number] => !!a);
    if (srcAssigns.length === 0) continue;
    counts.classes++;

    let main = assigns.find((a) => a.subjectId === T)?.teacherId ?? null;
    if (!main) {
      main = srcAssigns[0]?.teacherId ?? null;
      if (main) {
        await tx
          .insert(teachingAssignment)
          .values({ schoolId: actor.schoolId, classId: cls.id, subjectId: T, teacherId: main });
        await recordTeachingChange(tx, {
          schoolId: actor.schoolId,
          classId: cls.id,
          subjectId: T,
          teacherId: main,
          previousTeacherId: null,
          actorId: actor.userId,
        });
      }
    }

    // Guru mapel asal (utama dan pengampu bersama) menjadi pengampu bersama mapel tujuan; bagian = nama mapel asal.
    const parts = new Map<string, string[]>();
    for (const c of cos.filter((x) => x.subjectId === T))
      parts.set(c.teacherId, c.partLabel ? [c.partLabel] : []);
    for (const s of p.sources) {
      const teachers = [
        ...srcAssigns.filter((a) => a.subjectId === s.id).map((a) => ({ id: a.teacherId, label: s.name })),
        ...cos
          .filter((c) => c.subjectId === s.id)
          .map((c) => ({ id: c.teacherId, label: c.partLabel ?? s.name })),
      ];
      for (const t of teachers) {
        if (t.id === main) continue;
        const list = parts.get(t.id) ?? [];
        if (!list.includes(t.label)) list.push(t.label);
        parts.set(t.id, list);
      }
    }
    for (const [teacherId, labels] of parts) {
      const partLabel = labels.join(', ').slice(0, PART_MAX) || null;
      await tx
        .insert(teachingAssignmentCoTeacher)
        .values({ schoolId: actor.schoolId, classId: cls.id, subjectId: T, teacherId, partLabel })
        .onConflictDoUpdate({
          target: [
            teachingAssignmentCoTeacher.classId,
            teachingAssignmentCoTeacher.subjectId,
            teachingAssignmentCoTeacher.teacherId,
          ],
          set: { partLabel },
        });
      counts.coTeachers++;
    }
    await tx
      .delete(teachingAssignmentCoTeacher)
      .where(
        and(
          eq(teachingAssignmentCoTeacher.classId, cls.id),
          inArray(teachingAssignmentCoTeacher.subjectId, sourceIds),
        ),
      );
    for (const a of srcAssigns) {
      await tx.delete(teachingAssignment).where(eq(teachingAssignment.id, a.id));
      await recordTeachingChange(tx, {
        schoolId: actor.schoolId,
        classId: cls.id,
        subjectId: a.subjectId,
        teacherId: null,
        previousTeacherId: a.teacherId,
        actorId: actor.userId,
      });
      counts.assignmentsMoved++;
    }

    // Keikutsertaan: pertahankan milik mapel tujuan; bila belum ada, pakai milik mapel asal pertama.
    const parts2 = await tx
      .select()
      .from(classSubjectParticipation)
      .where(
        and(
          eq(classSubjectParticipation.classId, cls.id),
          inArray(classSubjectParticipation.subjectId, [T, ...sourceIds]),
        ),
      );
    const keep =
      parts2.find((r) => r.subjectId === T) ??
      p.sources.map((s) => parts2.find((r) => r.subjectId === s.id)).find(Boolean);
    for (const r of parts2) {
      if (r === keep) {
        if (r.subjectId !== T)
          await tx
            .update(classSubjectParticipation)
            .set({ subjectId: T })
            .where(eq(classSubjectParticipation.id, r.id));
      } else {
        await tx.delete(classSubjectParticipation).where(eq(classSubjectParticipation.id, r.id));
      }
    }
  }

  // Data per kelas lainnya: penilaian (dengan Bagian), jadwal, capaian TP, remedial/pengayaan, deskripsi rapor.
  for (const s of p.sources) {
    const moved = await tx
      .update(assessment)
      .set({ subjectId: T, partLabel: sql`coalesce(${assessment.partLabel}, ${s.name.slice(0, PART_MAX)})` })
      .where(and(inArray(assessment.classId, classIds), eq(assessment.subjectId, s.id)))
      .returning({ id: assessment.id });
    counts.assessments += moved.length;
  }
  const inClasses = <C extends { classId: unknown; subjectId: unknown }>(t: C) =>
    and(inArray(t.classId as never, classIds), inArray(t.subjectId as never, sourceIds));
  counts.scheduleEntries = (
    await tx
      .update(scheduleEntry)
      .set({ subjectId: T })
      .where(inClasses(scheduleEntry))
      .returning({ id: scheduleEntry.id })
  ).length;
  counts.other += (
    await tx
      .update(studentObjectiveAchievement)
      .set({ subjectId: T })
      .where(inClasses(studentObjectiveAchievement))
      .returning({ id: studentObjectiveAchievement.id })
  ).length;
  counts.other += (
    await tx
      .update(learningSupport)
      .set({ subjectId: T })
      .where(inClasses(learningSupport))
      .returning({ id: learningSupport.id })
  ).length;
  counts.other += (
    await tx
      .update(reportSubjectNarrative)
      .set({ subjectId: T })
      .where(inClasses(reportSubjectNarrative))
      .returning({ id: reportSubjectNarrative.id })
  ).length;

  // Kurikulum mapel asal pada fase/tingkat kelas terpilih: CP (+TP di dalamnya), ATP, KKTP, modul ajar.
  if (p.phases.length > 0) {
    counts.outcomes = (
      await tx
        .update(learningOutcome)
        .set({ subjectId: T })
        .where(and(inArray(learningOutcome.subjectId, sourceIds), inArray(learningOutcome.phase, p.phases)))
        .returning({ id: learningOutcome.id })
    ).length;
  }
  for (const s of p.sources) {
    // Nama ATP diberi akhiran mapel asal agar tidak bentrok dengan ATP mapel tujuan (unik per mapel, tahun, nama, tingkat),
    // kecuali namanya sudah memuat nama mapel asal.
    counts.flows += (
      await tx
        .update(learningFlow)
        .set({
          subjectId: T,
          name: sql`case when strpos(${learningFlow.name}, ${s.name}) > 0 then ${learningFlow.name} else left(${learningFlow.name} || ' – ' || ${s.name}, 120) end`,
        })
        .where(and(eq(learningFlow.subjectId, s.id), inArray(learningFlow.levelCode, p.levels)))
        .returning({ id: learningFlow.id })
    ).length;
  }
  counts.plans = (
    await tx
      .update(learningPlan)
      .set({ subjectId: T })
      .where(and(inArray(learningPlan.subjectId, sourceIds), inArray(learningPlan.levelCode, p.levels)))
      .returning({ id: learningPlan.id })
  ).length;
  // KKTP per TP pindah apa adanya; KKTP umum (tanpa TP) bentrok per (tingkat, program): yang sudah ada di tujuan menang,
  // selain itu milik mapel asal pertama, sisanya dihapus.
  const crit = await tx
    .select()
    .from(achievementCriteria)
    .where(
      and(
        inArray(achievementCriteria.subjectId, [T, ...sourceIds]),
        inArray(achievementCriteria.levelCode, p.levels),
      ),
    );
  const order = (id: string) => (id === T ? -1 : sourceIds.indexOf(id));
  const seen = new Set<string>();
  for (const r of [...crit].sort((a, b) => order(a.subjectId) - order(b.subjectId))) {
    const key = `${r.levelCode}|${r.programId ?? ''}|${r.objectiveId ?? ''}`;
    if (seen.has(key)) {
      await tx.delete(achievementCriteria).where(eq(achievementCriteria.id, r.id));
      continue;
    }
    seen.add(key);
    if (r.subjectId !== T) {
      await tx.update(achievementCriteria).set({ subjectId: T }).where(eq(achievementCriteria.id, r.id));
      counts.criteria++;
    }
  }
  return counts;
}
