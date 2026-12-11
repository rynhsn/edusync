import { describe, expect, it } from 'vitest';
import { groupInterimSubjects, interimCells } from './report-interim-lib';
import { fillTitle, interimTemplateSchema } from './report-interim-template';

describe('interimCells', () => {
  it('merata-rata persen per komponen kolom dan membulatkan', () => {
    const scores = [
      { componentId: 'tugas', percent: 90 },
      { componentId: 'tugas', percent: 75 },
      { componentId: 'uts', percent: 80.4 },
      { componentId: 'sas', percent: 10 },
    ];
    expect(interimCells(scores, ['tugas', 'uts'])).toEqual([83, 80]);
  });

  it('kolom tanpa skor = null dan urutan mengikuti kolom', () => {
    expect(interimCells([{ componentId: 'uts', percent: 70 }], ['tugas', 'uts'])).toEqual([null, 70]);
    expect(interimCells([], ['uts'])).toEqual([null]);
  });
});

describe('fillTitle dan templat', () => {
  it('mengisi {tahun} dan {semester}', () => {
    expect(fillTitle('TAHUN AJARAN {tahun} / {semester}', '2025/2026', 'Ganjil')).toBe(
      'TAHUN AJARAN 2025/2026 / Ganjil',
    );
  });

  const base = {
    titles: ['a', 'b', 'c'],
    showGroupHeadings: true,
    signatures: { homeroom: true, principal: false, parent: false },
  };
  const id = '00000000-0000-4000-8000-000000000001';
  it('1-6 kolom, komponen unik, judul dipangkas', () => {
    const full = { ...base, place: null };
    const ok = interimTemplateSchema.parse({ ...full, columns: [{ componentId: id, heading: '  Harian ' }] });
    expect(ok.columns[0]?.heading).toBe('Harian');
    const col = { componentId: id, heading: null };
    expect(interimTemplateSchema.safeParse({ ...full, columns: [] }).success).toBe(false);
    expect(interimTemplateSchema.safeParse({ ...full, columns: [col, col] }).success).toBe(false);
    expect(interimTemplateSchema.safeParse({ ...full, columns: Array(7).fill(col) }).success).toBe(false);
  });
});

describe('groupInterimSubjects', () => {
  const s = (id: string) => ({ id, name: id });
  it('urut menurut sort kelompok, mapel tanpa kelompok di akhir', () => {
    const groupOf = new Map([
      ['b', { label: 'Umum', section: 'A', sort: 20 }],
      ['a', { label: 'Agama', section: 'A', sort: 10 }],
      ['c', { label: 'Agama', section: 'A', sort: 10 }],
    ]);
    expect(groupInterimSubjects([s('b'), s('x'), s('a'), s('c')], groupOf)).toEqual([
      { label: 'Agama', section: 'A', subjects: [s('a'), s('c')] },
      { label: 'Umum', section: 'A', subjects: [s('b')] },
      { label: null, section: null, subjects: [s('x')] },
    ]);
  });

  it('tanpa kelompok sama sekali = satu kelompok tanpa judul', () => {
    expect(groupInterimSubjects([s('x')], new Map())).toEqual([
      { label: null, section: null, subjects: [s('x')] },
    ]);
  });
});
