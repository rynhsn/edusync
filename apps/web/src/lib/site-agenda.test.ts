import { describe, expect, it } from 'vitest';
import { groupByMonth } from './site-agenda';

describe('groupByMonth', () => {
  it('mengelompokkan per bulan, urut naik, tanpa duplikat dan tanpa tanggal kosong', () => {
    const r = groupByMonth([
      { id: 'c', eventDate: '2026-12-20' },
      { id: 'a', eventDate: '2026-11-05' },
      { id: 'x', eventDate: null },
      { id: 'b', eventDate: '2026-12-01' },
      { id: 'a', eventDate: '2026-11-05' },
    ]);
    expect(r.map((g) => [g.month, g.items.map((i) => i.id)])).toEqual([
      ['2026-11', ['a']],
      ['2026-12', ['b', 'c']],
    ]);
  });
  it('kosong menghasilkan daftar kosong', () => {
    expect(groupByMonth([])).toEqual([]);
  });
});
