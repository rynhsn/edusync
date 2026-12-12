import { describe, expect, it } from 'vitest';
import { buildEraporGrades, eraporGradeRows, eraporIssue } from './erapor-grades';

const c = (achieved: boolean | null) => ({ achieved });

describe('eraporGradeRows', () => {
  it('memetakan T/R/kosong apa adanya dan membulatkan nilai', () => {
    const rows = eraporGradeRows(
      [
        { name: 'A', nisn: '1', cells: [c(true), c(false), c(null)] },
        { name: 'B', nisn: null, cells: [c(true)] },
      ],
      (i) => (i ? null : 82.6),
    );
    expect(rows).toEqual([
      { no: 1, nisn: '1', name: 'A', score: 83, marks: ['T', 'R', ''] },
      { no: 2, nisn: '', name: 'B', score: null, marks: ['T'] },
    ]);
  });

  it('mengurutkan menurut nama tanpa membedakan huruf besar, nilai tetap milik muridnya', () => {
    const rows = eraporGradeRows(
      [
        { name: 'citra', nisn: '3', cells: [] },
        { name: 'Ahmad', nisn: '1', cells: [] },
        { name: 'Budi', nisn: '2', cells: [] },
      ],
      (i) => [70, 90, 80][i] ?? null,
    );
    expect(rows.map((r) => [r.no, r.name, r.score])).toEqual([
      [1, 'Ahmad', 90],
      [2, 'Budi', 80],
      [3, 'citra', 70],
    ]);
  });
});

describe('eraporIssue', () => {
  it.each([
    [85, [c(true), c(true)], 'need_not_achieved'],
    [85, [c(true), c(false)], null],
    [99.6, [c(false)], 'perfect_with_not_achieved'],
    [100, [c(true), c(null)], null],
    [null, [c(true)], null],
  ] as const)('nilai %s', (final, cells, issue) => {
    expect(eraporIssue(final, cells)).toBe(issue);
  });

  it('mengikuti ambang sekolah', () => {
    expect(eraporIssue(92, [c(true)], 90)).toBeNull();
    expect(eraporIssue(92, [c(false)], 90)).toBe('perfect_with_not_achieved');
    expect(eraporIssue(89.4, [c(true)], 90)).toBe('need_not_achieved');
  });
});

describe('buildEraporGrades', () => {
  it('menyembunyikan baris uraian TP dan menulis murid mulai baris 5', async () => {
    const { Workbook } = await import('exceljs');
    const blob = await buildEraporGrades(
      'T',
      [{ code: '7.1.1', description: 'Uraian panjang' }],
      [{ no: 1, nisn: '1', name: 'A', score: 80, marks: ['T'] }],
    );
    const wb = new Workbook();
    await wb.xlsx.load(await blob.arrayBuffer());
    const sheet = wb.getWorksheet('Nilai')!;
    expect(sheet.getRow(4).hidden).toBe(true);
    expect(sheet.getCell('E4').value).toBe('Uraian panjang');
    expect(sheet.getCell('C5').value).toBe('A');
  });
});
