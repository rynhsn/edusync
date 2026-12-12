import { describe, expect, it } from 'vitest';
import { type DocItem, promesSheets, protaGroups } from './teaching-docs';

const sem = [
  { id: 's2', name: 'Genap', startsOn: '2027-01-04', endsOn: '2027-06-20' },
  { id: 's1', name: 'Ganjil', startsOn: '2026-07-13', endsOn: '2026-12-18' },
];
const it_ = (
  code: string,
  weeks: number | null,
  periods: number | null,
  semesterId: string | null,
): DocItem => ({
  objectiveCode: code,
  objectiveDescription: code,
  weeks,
  periods,
  semesterId,
});

describe('protaGroups', () => {
  it('urut semester, jumlahkan minggu/JP, item tanpa semester terakhir', () => {
    const g = protaGroups([it_('a', 2, 4, 's2'), it_('b', 3, 6, 's1'), it_('c', null, 2, null)], sem);
    expect(g.map((x) => [x.semesterName, x.items.length, x.weeks, x.periods])).toEqual([
      ['Ganjil', 1, 3, 6],
      ['Genap', 1, 2, 4],
      ['', 1, 0, 2],
    ]);
  });
});

describe('promesSheets', () => {
  it('menaruh minggu berurutan dari awal semester ke bulan dan minggu ke-n', () => {
    const [ganjil] = promesSheets([it_('a', 3, 6, 's1'), it_('b', 2, 8, 's1')], sem);
    expect(ganjil!.months.map((m) => m.key)).toEqual([
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    // 13 Jul (mg 2), 20 Jul (mg 3), 27 Jul (mg 4); lalu 3 Agu (mg 1) dan 10 Agu (mg 2), 4 JP/minggu.
    expect([...ganjil!.rows[0]!.cells]).toEqual([
      ['2026-07:1', 2],
      ['2026-07:2', 2],
      ['2026-07:3', 2],
    ]);
    expect([...ganjil!.rows[1]!.cells]).toEqual([
      ['2026-08:0', 4],
      ['2026-08:1', 4],
    ]);
  });
  it('minggu melewati akhir semester ditahan di bulan terakhir; semester kosong dilewati', () => {
    const sheets = promesSheets([it_('a', 60, 60, 's1')], sem);
    expect(sheets).toHaveLength(1);
    expect([...sheets[0]!.rows[0]!.cells.keys()].every((k) => k <= '2026-12:4')).toBe(true);
  });
});
