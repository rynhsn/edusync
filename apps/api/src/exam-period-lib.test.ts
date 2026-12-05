import { describe, expect, it } from 'vitest';
import { addMinutes, covers, overlaps } from './exam-period-lib';

describe('masa ujian', () => {
  it('menghitung jam selesai dan irisan rentang', () => {
    expect(addMinutes('07:30', 90)).toBe('09:00');
    expect(addMinutes('23:30', 90)).toBe('23:59');
    expect(overlaps('07:00', '07:40', '07:30', '09:00')).toBe(true);
    expect(overlaps('09:00', '09:40', '07:30', '09:00')).toBe(false);
  });

  it('mencocokkan cakupan', () => {
    const c = { id: 'k1', programId: 'p1', level: 'X' };
    const p = { scope: 'school', classId: null, programId: null, level: null } as const;
    expect(covers(p, c)).toBe(true);
    expect(covers({ ...p, scope: 'level', level: 'X' }, c)).toBe(true);
    expect(covers({ ...p, scope: 'level', level: 'XI' }, c)).toBe(false);
    expect(covers({ ...p, scope: 'program', programId: 'p2' }, c)).toBe(false);
    expect(covers({ ...p, scope: 'class', classId: 'k1' }, c)).toBe(true);
  });
});
