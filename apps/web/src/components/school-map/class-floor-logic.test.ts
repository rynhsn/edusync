import { describe, expect, it } from 'vitest';
import { arrivedPct, byLevel, type LiveClass, leaderboard, seats } from './class-floor-logic';

const cls = (o: Partial<LiveClass>): LiveClass => ({
  id: o.name ?? 'x',
  name: 'X',
  level: '7',
  total: 0,
  present: 0,
  late: 0,
  excused: 0,
  sick: 0,
  absent: 0,
  notYet: 0,
  lesson: null,
  unfilled: 0,
  ...o,
});

describe('seats', () => {
  it('urut status dan sisa kosong', () => {
    expect(seats(cls({ total: 6, present: 2, late: 1, sick: 1, absent: 1, notYet: 1 }))).toEqual([
      'present',
      'present',
      'late',
      'leave',
      'absent',
      'empty',
    ]);
  });
  it('kelas besar diskalakan ke batas kursi', () => {
    const s = seats(cls({ total: 72, present: 72 }), 36);
    expect(s).toHaveLength(36);
    expect(new Set(s)).toEqual(new Set(['present']));
    expect(seats(cls({ total: 0 }))).toEqual([]);
  });
});

describe('leaderboard dan pengelompokan', () => {
  it('peringkat porsi tepat waktu, seri diurut nama, kelas kosong dilewati', () => {
    const list = [
      cls({ name: '7B', total: 10, present: 8 }),
      cls({ name: '7A', total: 10, present: 8 }),
      cls({ name: '8A', total: 4, present: 4 }),
      cls({ name: '9A', total: 0 }),
      cls({ name: '9B', total: 5, late: 5 }),
    ];
    expect(leaderboard(list).map((c) => [c.name, c.pct])).toEqual([
      ['8A', 100],
      ['7A', 80],
      ['7B', 80],
    ]);
  });
  it('persentase datang dan kelompok tingkat', () => {
    expect(arrivedPct(cls({ total: 4, present: 1, late: 1 }))).toBe(50);
    expect(arrivedPct(cls({ total: 0 }))).toBeNull();
    const g = byLevel([
      cls({ name: 'a', level: '7' }),
      cls({ name: 'b', level: '7' }),
      cls({ name: 'c', level: '8' }),
    ]);
    expect(g.map((x) => [x.level, x.classes.length])).toEqual([
      ['7', 2],
      ['8', 1],
    ]);
  });
});
