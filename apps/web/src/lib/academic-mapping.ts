/**
 * Saling saring pilihan tingkat → jurusan → kelas → mapel dari pemetaan satu tahun ajaran
 * (`GET /v1/academic-years/{id}/mapping`). Tiap fungsi mengembalikan himpunan id yang cocok, atau null bila tidak ada
 * penyaring (artinya: jangan menyaring). `keep` menerapkan himpunan itu ke daftar opsi, dan kembali ke daftar penuh bila
 * hasilnya kosong supaya halaman penyiapan (tahun baru, kelas tanpa pengampu) tetap bisa dipakai.
 */

export interface AcademicMapping {
  classes: { id: string; name: string; level: string; programId: string | null }[];
  assignments: { classId: string; subjectId: string }[];
  allocations: { levelCode: string; programId: string | null; subjectId: string }[];
}

export interface MappingFilter {
  level?: string | null;
  programId?: string | null;
  classId?: string | null;
  subjectId?: string | null;
}

const has = (v: string | null | undefined): v is string => !!v;

function matchingClasses(m: AcademicMapping, f: MappingFilter) {
  const subjectClasses = has(f.subjectId)
    ? new Set(m.assignments.filter((a) => a.subjectId === f.subjectId).map((a) => a.classId))
    : null;
  return m.classes.filter(
    (c) =>
      (!has(f.classId) || c.id === f.classId) &&
      (!has(f.level) || c.level === f.level) &&
      (!has(f.programId) || c.programId === f.programId) &&
      (!subjectClasses || subjectClasses.has(c.id)),
  );
}

const anyFilter = (f: MappingFilter) =>
  has(f.level) || has(f.programId) || has(f.classId) || has(f.subjectId);

/** Tingkat yang punya kelas cocok dengan penyaring (jurusan, mapel). */
export function levelsFor(
  m: AcademicMapping | undefined,
  f: Omit<MappingFilter, 'level'>,
): Set<string> | null {
  if (!m || !anyFilter(f)) return null;
  const levels = new Set(matchingClasses(m, f).map((c) => c.level));
  // Struktur kurikulum juga menandai tingkat sebuah mapel walau belum ada kelas yang diampu.
  if (has(f.subjectId) && !has(f.classId)) {
    for (const a of m.allocations)
      if (a.subjectId === f.subjectId && (!has(f.programId) || !a.programId || a.programId === f.programId))
        levels.add(a.levelCode);
  }
  return levels;
}

/** Jurusan yang dipakai kelas yang cocok dengan penyaring (tingkat, mapel). */
export function programsFor(
  m: AcademicMapping | undefined,
  f: Omit<MappingFilter, 'programId'>,
): Set<string> | null {
  if (!m || !anyFilter(f)) return null;
  return new Set(
    matchingClasses(m, f)
      .map((c) => c.programId)
      .filter(has),
  );
}

/** Kelas yang cocok dengan penyaring (tingkat, jurusan, mapel yang diampu di kelas itu). */
export function classesFor(
  m: AcademicMapping | undefined,
  f: Omit<MappingFilter, 'classId'>,
): Set<string> | null {
  if (!m || !anyFilter(f)) return null;
  return new Set(matchingClasses(m, f).map((c) => c.id));
}

/**
 * Mapel yang dipakai: di kelas terpilih (punya pengampu), atau di tingkat/jurusan terpilih (diampu di salah satu
 * kelasnya, atau tercantum di struktur kurikulum tingkat itu).
 */
export function subjectsFor(
  m: AcademicMapping | undefined,
  f: Omit<MappingFilter, 'subjectId'>,
): Set<string> | null {
  if (!m || !anyFilter(f)) return null;
  const classIds = new Set(matchingClasses(m, f).map((c) => c.id));
  const out = new Set(m.assignments.filter((a) => classIds.has(a.classId)).map((a) => a.subjectId));
  if (!has(f.classId)) {
    for (const a of m.allocations)
      if (
        (!has(f.level) || a.levelCode === f.level) &&
        (!has(f.programId) || !a.programId || a.programId === f.programId)
      )
        out.add(a.subjectId);
  }
  return out;
}

/** Terapkan himpunan id ke daftar opsi; null atau hasil kosong = daftar penuh. */
export function keep<T>(all: T[], ids: Set<string> | null, idOf: (item: T) => string): T[] {
  if (!ids) return all;
  const narrowed = all.filter((item) => ids.has(idOf(item)));
  return narrowed.length ? narrowed : all;
}
