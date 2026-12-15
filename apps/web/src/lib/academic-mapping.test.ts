import { describe, expect, it } from 'vitest';
import {
  type AcademicMapping,
  classesFor,
  keep,
  levelsFor,
  programsFor,
  subjectsFor,
} from './academic-mapping';

// SMK: X berjurusan TJKT (mapel SK, PD), XI berjurusan TKJ (AIJ; TLJ hanya di struktur kurikulum).
const m: AcademicMapping = {
  classes: [
    { id: 'x', name: 'X', level: 'X', programId: 'tjkt' },
    { id: 'xi', name: 'XI', level: 'XI', programId: 'tkj' },
    { id: 'xii', name: 'XII', level: 'XII', programId: 'tkj' },
  ],
  assignments: [
    { classId: 'x', subjectId: 'sk' },
    { classId: 'x', subjectId: 'pd' },
    { classId: 'xi', subjectId: 'aij' },
    { classId: 'xii', subjectId: 'aij' },
    { classId: 'x', subjectId: 'mtk' },
    { classId: 'xi', subjectId: 'mtk' },
  ],
  allocations: [
    { levelCode: 'XI', programId: 'tkj', subjectId: 'tlj' },
    { levelCode: 'XI', programId: null, subjectId: 'pai' },
  ],
};

const sorted = (s: Set<string> | null) => (s ? [...s].sort() : s);

describe('saling saring pemetaan akademik', () => {
  it('tanpa penyaring atau tanpa data: tidak menyaring', () => {
    expect(programsFor(m, {})).toBeNull();
    expect(subjectsFor(undefined, { classId: 'x' })).toBeNull();
  });

  it('tingkat → jurusan, jurusan → tingkat dan kelas', () => {
    expect(sorted(programsFor(m, { level: 'XI' }))).toEqual(['tkj']);
    expect(sorted(programsFor(m, { level: 'X' }))).toEqual(['tjkt']);
    expect(sorted(levelsFor(m, { programId: 'tkj' }))).toEqual(['XI', 'XII']);
    expect(sorted(classesFor(m, { level: 'XI', programId: 'tkj' }))).toEqual(['xi']);
  });

  it('kelas → mapel hanya yang diampu; tingkat → mapel ikut struktur kurikulum', () => {
    expect(sorted(subjectsFor(m, { classId: 'x' }))).toEqual(['mtk', 'pd', 'sk']);
    expect(sorted(subjectsFor(m, { level: 'XI' }))).toEqual(['aij', 'mtk', 'pai', 'tlj']);
    expect(sorted(subjectsFor(m, { level: 'XI', programId: 'tjkt' }))).toEqual(['pai']);
  });

  it('mapel → kelas dan tingkat', () => {
    expect(sorted(classesFor(m, { subjectId: 'aij' }))).toEqual(['xi', 'xii']);
    expect(sorted(levelsFor(m, { subjectId: 'tlj' }))).toEqual(['XI']);
  });

  it('keep: hasil kosong kembali ke daftar penuh', () => {
    const all = [{ id: 'a' }, { id: 'b' }];
    expect(keep(all, new Set(['b']), (x) => x.id)).toEqual([{ id: 'b' }]);
    expect(keep(all, new Set(), (x) => x.id)).toEqual(all);
    expect(keep(all, null, (x) => x.id)).toEqual(all);
  });
});
