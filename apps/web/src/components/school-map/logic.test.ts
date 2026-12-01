import { describe, expect, it } from 'vitest';
import { compactRupiah, describeBuildings, mergeActivity } from './logic';
import type { LiveEvent, LiveSnapshot } from './types';

const ev = (id: string, at = '2026-10-30T00:00:00Z'): LiveEvent => ({
  id,
  kind: 'arrival',
  at,
  className: '7A',
  studentName: 'X',
});

const snapshot = (over: Partial<LiveSnapshot> = {}): LiveSnapshot => ({
  date: '2026-10-30',
  time: '08:15',
  closed: null,
  attendance: { total: 100, present: 70, late: 5, excused: 2, sick: 3, absent: 0, notYet: 20 },
  lessons: { running: [], currentPeriod: null, nextPeriodStartsAt: null, unfilled: 0 },
  finance: { openInvoices: 3, outstanding: 12_500_000, overdueOutstanding: 2_000_000, paidToday: 0 },
  messaging: { queued: 4, failed24h: 1 },
  extracurricular: { sessionsToday: 2 },
  ...over,
});

describe('mergeActivity', () => {
  it('menaruh yang terbaru dahulu, tanpa duplikat, maks 8', () => {
    const prev = [ev('a', '2026-10-30T01:00:00Z'), ev('b', '2026-10-30T02:00:00Z')];
    const incoming = [ev('b', '2026-10-30T02:00:00Z'), ev('c', '2026-10-30T03:00:00Z')];
    expect(mergeActivity(prev, incoming).map((e) => e.id)).toEqual(['c', 'b', 'a']);
    const lots = Array.from({ length: 12 }, (_, i) => ev(`x${i}`, `2026-10-30T0${i % 10}:00:00Z`));
    expect(mergeActivity([], lots)).toHaveLength(8);
  });
});

describe('compactRupiah', () => {
  it('meringkas nominal', () => {
    expect(compactRupiah(0)).toBe('Rp 0');
    expect(compactRupiah(750)).toBe('Rp 750');
    expect(compactRupiah(750_000)).toBe('Rp 750 rb');
    expect(compactRupiah(12_500_000)).toBe('Rp 12,5 jt');
    expect(compactRupiah(3_200_000_000)).toBe('Rp 3,2 M');
    expect(compactRupiah(-1_500)).toBe('-Rp 1,5 rb');
  });
});

describe('describeBuildings', () => {
  it('mengisi lencana dari snapshot', () => {
    const b = describeBuildings(snapshot(), { onDuty: true });
    expect(b.gate?.primary).toBe('75/100');
    expect(b.gate?.lines.map((l) => l.key)).toEqual(['gateMain', 'gateLate', 'gateNotYet']);
    expect(b.office?.primary).toBe('Rp 12,5 jt');
    expect(b.office?.attention).toBe(true);
    expect(b.office?.lines[1]?.values.amount).toBe('Rp 2.000.000');
    expect(b.mail?.attention).toBe(true);
    expect(b.field?.primary).toBe('2');
    expect(b.teachers?.accent).toBe(true);
  });

  it('bagian null membuat bangunan tidak aktif', () => {
    const b = describeBuildings(snapshot({ finance: null, messaging: null, attendance: null }), {});
    expect(b.office).toBeNull();
    expect(b.mail).toBeNull();
    expect(b.gate).toBeNull();
    expect(b.teachers).toBeNull();
    expect(b.classes).not.toBeNull();
  });

  it('jam belum diabsen menandai gedung kelas', () => {
    const b = describeBuildings(
      snapshot({
        lessons: {
          running: [
            { className: '7A', subjectName: 'IPA', periodNumber: 2, startsAt: '08:00', endsAt: '08:40' },
          ],
          currentPeriod: 2,
          nextPeriodStartsAt: null,
          unfilled: 2,
        },
      }),
    );
    expect(b.classes?.primary).toBe('1');
    expect(b.classes?.attention).toBe(true);
    expect(b.classes?.lines.map((l) => l.key)).toEqual(['classesMain', 'classesUnfilled']);
  });

  it('tanpa snapshot semua bangunan nonaktif', () => {
    const b = describeBuildings(null);
    expect(Object.values(b).every((v) => v === null)).toBe(true);
  });
});
