import { describe, expect, it } from 'vitest';
import { dependentsToRemove, inactiveModule, tick, untick } from './permission-deps';

describe('syarat izin di editor peran', () => {
  it('mencentang menambah semua syaratnya dan melaporkannya', () => {
    const r = tick([], 'grade:input');
    expect(r.permissions).toEqual(expect.arrayContaining(['grade:input', 'grade:read', 'class:read']));
    expect(r.added).not.toContain('grade:input');
    expect(r.added).toContain('class:read');
  });
  it('tidak melaporkan syarat yang sudah dicentang', () => {
    expect(tick(['class:read'], 'grade:read').added).not.toContain('class:read');
  });
  it('mencabut membawa serta yang bergantung, hanya yang terpilih', () => {
    const cur = ['class:read', 'academic_year:read', 'grade:read', 'subject:read', 'student:read'];
    expect(dependentsToRemove(cur, 'class:read')).toEqual(
      expect.arrayContaining(['grade:read', 'student:read']),
    );
    expect(untick(cur, 'class:read')).toEqual(['academic_year:read', 'subject:read']);
    expect(dependentsToRemove(['class:read'], 'class:read')).toEqual([]);
  });
  it('modul belum aktif hanya untuk izin modul berbayar', () => {
    expect(inactiveModule('finance:read', () => false)).toBe('finance');
    expect(inactiveModule('finance:read', () => true)).toBeNull();
    expect(inactiveModule('schedule:read', () => false)).toBeNull();
  });
});
