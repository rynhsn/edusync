import { describe, expect, it } from 'vitest';
import type { LiveSnapshot } from '@/components/school-map/types';
import { dailyMissions } from './missions';

const snap = (over: Partial<LiveSnapshot>): LiveSnapshot => ({
  date: '2026-12-01',
  time: '08:00',
  closed: null,
  attendance: null,
  lessons: null,
  finance: null,
  messaging: null,
  extracurricular: null,
  ...over,
});
const att = (o: Partial<NonNullable<LiveSnapshot['attendance']>>) => ({
  total: 10,
  present: 0,
  late: 0,
  excused: 0,
  sick: 0,
  absent: 0,
  notYet: 10,
  ...o,
});
const lessons = (unfilled: number) => ({
  running: [],
  currentPeriod: null,
  nextPeriodStartsAt: null,
  unfilled,
});

describe('dailyMissions', () => {
  it('tanpa snapshot atau hari libur tidak ada misi', () => {
    expect(dailyMissions(null)).toEqual([]);
    expect(dailyMissions(snap({ closed: { type: 'holiday', title: 'Libur' }, lessons: lessons(0) }))).toEqual(
      [],
    );
  });

  it('kedatangan: progres dari yang sudah tercatat; tepat waktu baru muncul setelah ada yang datang', () => {
    const [arr, ...rest] = dailyMissions(snap({ attendance: att({ notYet: 10 }) }));
    expect(arr).toMatchObject({ key: 'arrivals', progress: 0, done: false, count: 10 });
    expect(rest).toEqual([]);
    const m = dailyMissions(snap({ attendance: att({ present: 8, late: 1, sick: 1, notYet: 0 }) }));
    expect(m.map((x) => [x.key, x.done])).toEqual([
      ['arrivals', true],
      ['onTime', false],
    ]);
  });

  it('tepat waktu selesai pada 90%', () => {
    const [, onTime] = dailyMissions(snap({ attendance: att({ present: 9, late: 1, notYet: 0 }) }));
    expect(onTime).toMatchObject({ done: true, progress: 1, count: 1 });
  });

  it('absen kelas selesai bila tidak ada jam yang belum diisi', () => {
    expect(dailyMissions(snap({ lessons: lessons(0) }))[0]).toMatchObject({ key: 'lessons', done: true });
    expect(dailyMissions(snap({ lessons: lessons(3) }))[0]).toMatchObject({ done: false, count: 3 });
  });
});
