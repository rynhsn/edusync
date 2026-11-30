import { describe, expect, it } from 'vitest';
import { mergeReportGroups } from './report-group';

const settings = { predicateA: 90, predicateB: 80, predicateC: 70 } as never;
const row = (id: string, final: number | null, kkm = 75, description: string | null = null) => ({
  id,
  name: id.toUpperCase(),
  final,
  kkm,
  description,
});

describe('mergeReportGroups', () => {
  it('tanpa label: baris tidak berubah', () => {
    const rows = [row('a', 80), row('b', 90)];
    expect(mergeReportGroups(rows, new Map(), settings)).toEqual(rows);
  });

  it('berbobot JP: satu baris bernama label di posisi anggota pertama', () => {
    const g = { label: 'Dasar TJKT' };
    const groups = new Map([
      ['b', { ...g, weeklyPeriods: 2 }],
      ['c', { ...g, weeklyPeriods: 6 }],
    ]);
    const out = mergeReportGroups(
      [row('a', 70), row('b', 80, 70), row('c', 90, 78), row('d', 60)],
      groups,
      settings,
    );
    expect(out.map((r) => r.id)).toEqual(['a', 'b', 'd']);
    expect(out[1]).toMatchObject({ name: 'Dasar TJKT', final: 87.5, kkm: 76, predicate: 'B' });
  });

  it('JP kosong: rata-rata biasa; anggota tanpa nilai dilewati; semua kosong = null', () => {
    const groups = new Map([
      ['a', { label: 'G', weeklyPeriods: 4 }],
      ['b', { label: 'G', weeklyPeriods: null }],
    ]);
    expect(mergeReportGroups([row('a', 80), row('b', 90)], groups, settings)[0]).toMatchObject({ final: 85 });
    expect(mergeReportGroups([row('a', 80), row('b', null)], groups, settings)[0]).toMatchObject({
      final: 80,
    });
    expect(mergeReportGroups([row('a', null), row('b', null)], groups, settings)[0]).toMatchObject({
      final: null,
      predicate: null,
    });
  });

  it('deskripsi: manual wakil didahulukan, selain itu digabung', () => {
    const groups = new Map([
      ['a', { label: 'G', weeklyPeriods: 1 }],
      ['b', { label: 'G', weeklyPeriods: 1 }],
    ]);
    const joined = mergeReportGroups([row('a', 80, 75, 'baik'), row('b', 80, 75, 'cukup')], groups, settings);
    expect(joined[0]?.description).toBe('A: baik; B: cukup');
    const manual = mergeReportGroups(
      [{ ...row('a', 80, 75, 'manual'), manual: true }, row('b', 80, 75, 'cukup')],
      groups,
      settings,
    );
    expect(manual[0]?.description).toBe('manual');
  });

  it('satu anggota saja tetap diganti nama label', () => {
    const out = mergeReportGroups(
      [row('a', 80)],
      new Map([['a', { label: 'G', weeklyPeriods: 2 }]]),
      settings,
    );
    expect(out[0]).toMatchObject({ id: 'a', name: 'G', final: 80 });
  });
});
