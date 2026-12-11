import { describe, expect, it } from 'vitest';
import { eraporGradeRows, eraporIssue } from './erapor-grades';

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
