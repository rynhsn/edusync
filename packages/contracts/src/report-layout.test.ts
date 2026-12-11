import { describe, expect, it } from 'vitest';
import {
  DEFAULT_INTERIM_LAYOUT,
  DEFAULT_REPORT_LAYOUT,
  REPORT_BLOCKS,
  resolveInterimLayout,
  resolveReportLayout,
} from './report-layout';

describe('resolveReportLayout', () => {
  it('null atau sampah = bawaan', () => {
    expect(resolveReportLayout(null)).toEqual(DEFAULT_REPORT_LAYOUT);
    expect(resolveReportLayout('x')).toEqual(DEFAULT_REPORT_LAYOUT);
    expect(resolveReportLayout({ marginMm: 999 })).toEqual(DEFAULT_REPORT_LAYOUT);
  });

  it('mempertahankan urutan tersimpan, membuang kunci asing, menambah blok yang hilang', () => {
    const r = resolveReportLayout({
      fontSizePt: 10,
      blocks: [
        { key: 'signatures', visible: false, title: 'TTD' },
        { key: 'bogus', visible: true, title: null },
        { key: 'title', visible: true, title: 'RAPOR' },
        { key: 'title', visible: false, title: null },
      ],
      grades: { columns: [{ key: 'description', visible: false, weight: 3 }] },
    });
    expect(r.fontSizePt).toBe(10);
    expect(r.blocks.map((b) => b.key).slice(0, 2)).toEqual(['signatures', 'title']);
    expect(r.blocks).toHaveLength(REPORT_BLOCKS.length);
    expect(r.blocks[0]).toEqual({ key: 'signatures', visible: false, title: 'TTD' });
    expect(r.grades.columns[0]).toEqual({ key: 'description', visible: false, weight: 3 });
    expect(r.grades.columns).toHaveLength(5);
  });
});

describe('resolveInterimLayout', () => {
  it('templat lama: penanda tangan dari boolean', () => {
    const r = resolveInterimLayout(undefined, { homeroom: true, principal: true, parent: false });
    expect(r.signatures.filter((s) => s.visible).map((s) => s.key)).toEqual(['principal', 'homeroom']);
  });

  it('tata letak tersimpan menang atas boolean lama', () => {
    const r = resolveInterimLayout(
      { subjectWeight: 3 },
      { homeroom: false, principal: false, parent: false },
    );
    expect(r.subjectWeight).toBe(3);
    expect(resolveInterimLayout(null)).toEqual(DEFAULT_INTERIM_LAYOUT);
  });
});
