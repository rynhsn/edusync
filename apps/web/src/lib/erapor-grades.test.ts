import { describe, expect, it } from 'vitest';
import { eraporGradeRows } from './erapor-grades';

const cell = (achieved: boolean | null, percent: number | null) => ({ achieved, percent });

describe('eraporGradeRows', () => {
  it('memetakan T/R/kosong dan membulatkan nilai', () => {
    const [r] = eraporGradeRows(
      [{ name: 'A', nisn: '1', cells: [cell(true, 90), cell(false, 50), cell(null, null)] }],
      () => 82.6,
    );
    expect(r).toMatchObject({ score: 83, marks: ['T', 'R', ''], autoR: null });
  });

  it('nilai < 100 tanpa R: TP tercapai dengan persen terendah jadi R', () => {
    const [r] = eraporGradeRows(
      [{ name: 'A', nisn: null, cells: [cell(true, 90), cell(true, 78), cell(true, null)] }],
      () => 85,
    );
    expect(r).toMatchObject({ nisn: '', marks: ['T', 'R', 'T'], autoR: 1 });
  });

  it('nilai 100 atau tanpa nilai: tidak ada R otomatis', () => {
    const rows = eraporGradeRows(
      [
        { name: 'A', nisn: '1', cells: [cell(true, 100)] },
        { name: 'B', nisn: '2', cells: [cell(true, 70)] },
      ],
      (i) => (i === 0 ? 100 : null),
    );
    expect(rows.map((r) => [r.score, r.marks, r.autoR])).toEqual([
      [100, ['T'], null],
      [null, ['T'], null],
    ]);
  });
});
