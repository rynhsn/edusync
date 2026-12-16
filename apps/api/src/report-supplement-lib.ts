import {
  and,
  asc,
  classRoom,
  eq,
  guardian,
  inArray,
  refEducationProfile,
  school,
  schoolIdentity,
  student,
  studentGuardian,
  studentTransfer,
  type Tx,
} from '@edusync/db';
import { resolvePrincipal } from './principal-lib';
import { loadReportSettings } from './report-card-lib';
import { type SemesterWindow, semesterRosterOf } from './student-mobility-lib';

type Relation = 'father' | 'mother' | 'guardian';
interface Person {
  name: string;
  address: string | null;
  phone: string | null;
  occupation: string | null;
}

/**
 * Bahan Pelengkap Rapor satu kelas: identitas sekolah, identitas tiap murid (dengan ayah, ibu, wali), dan mutasi masuk/keluar.
 * Murid sama dengan daftar rapor semester itu. Tenant: `tx` dibatasi RLS.
 */
export async function buildSupplement(tx: Tx, schoolId: string, cls: { id: string }, sem: SemesterWindow) {
  const { rows: roster } = await semesterRosterOf(tx, cls.id, sem);
  const ids = roster.map((r) => r.id);
  const [[sch], [identity], settings, principal, students, guardians, transfers] = await Promise.all([
    tx
      .select({
        name: school.name,
        npsn: school.npsn,
        level: refEducationProfile.name,
        levelKey: refEducationProfile.key,
        authority: refEducationProfile.authority,
      })
      .from(school)
      .leftJoin(refEducationProfile, eq(refEducationProfile.key, school.educationProfile))
      .where(eq(school.id, schoolId)),
    tx.select().from(schoolIdentity).where(eq(schoolIdentity.schoolId, schoolId)),
    loadReportSettings(tx),
    resolvePrincipal(tx, schoolId),
    ids.length ? tx.select().from(student).where(inArray(student.id, ids)) : [],
    ids.length
      ? tx
          .select({
            studentId: studentGuardian.studentId,
            relation: studentGuardian.relation,
            isPrimary: studentGuardian.isPrimary,
            name: guardian.name,
            address: guardian.address,
            phone: guardian.phone,
            occupation: guardian.occupation,
          })
          .from(studentGuardian)
          .innerJoin(guardian, eq(guardian.id, studentGuardian.guardianId))
          .where(inArray(studentGuardian.studentId, ids))
      : [],
    ids.length
      ? tx
          .select({
            studentId: studentTransfer.studentId,
            direction: studentTransfer.direction,
            effectiveOn: studentTransfer.effectiveOn,
            className: classRoom.name,
            reason: studentTransfer.reason,
            reasonNote: studentTransfer.reasonNote,
            counterpartSchoolName: studentTransfer.counterpartSchoolName,
          })
          .from(studentTransfer)
          .leftJoin(classRoom, eq(classRoom.id, studentTransfer.classId))
          .where(and(inArray(studentTransfer.studentId, ids)))
          .orderBy(asc(studentTransfer.effectiveOn))
      : [],
  ]);
  const byId = new Map(students.map((s) => [s.id, s]));
  const people = new Map<string, Partial<Record<Relation, Person>>>();
  // Wali utama lebih dulu supaya dialah yang dipakai bila satu relasi tercatat dua kali.
  for (const g of [...guardians].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary))) {
    if (g.relation === 'other') continue;
    const m = people.get(g.studentId) ?? {};
    m[g.relation] ??= { name: g.name, address: g.address, phone: g.phone, occupation: g.occupation };
    people.set(g.studentId, m);
  }
  return {
    school: {
      name: identity?.officialName || sch?.name || '',
      npsn: sch?.npsn ?? null,
      levelName: sch?.level ?? null,
      levelKey: sch?.levelKey ?? null,
      authority: sch?.authority ?? null,
      street: identity?.street ?? null,
      village: identity?.village ?? null,
      district: identity?.district ?? null,
      city: identity?.city ?? null,
      province: identity?.province ?? null,
      postalCode: identity?.postalCode ?? null,
      phone: identity?.phone ?? null,
      email: identity?.email ?? null,
      website: identity?.website ?? null,
    },
    place: settings.city,
    principal: principal ? { name: principal.name, nip: principal.nip } : null,
    students: roster.flatMap((r) => {
      const s = byId.get(r.id);
      if (!s) return [];
      const p = people.get(s.id) ?? {};
      return [
        {
          id: s.id,
          name: s.name,
          nis: s.nis,
          nisn: s.nisn,
          birthPlace: s.birthPlace,
          birthDate: s.birthDate,
          gender: s.gender,
          religion: s.religion,
          familyStatus: s.familyStatus,
          childOrder: s.childOrder,
          address: s.address,
          phone: s.phone,
          previousSchool: s.previousSchool,
          admittedClass: s.admittedClass,
          admittedOn: s.admittedOn,
          father: p.father ?? null,
          mother: p.mother ?? null,
          guardian: p.guardian ?? null,
          transfers: transfers.filter((t) => t.studentId === s.id).map(({ studentId: _, ...t }) => t),
        },
      ];
    }),
  };
}
