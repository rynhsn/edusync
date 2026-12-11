import { describe, expect, it } from 'vitest';
import {
  DEFAULT_INTERIM_LAYOUT,
  DEFAULT_REPORT_LAYOUT,
  REPORT_BLOCKS,
  resolveInterimLayout,
  resolveReportLayout,
} from './report-layout';
import { DEFAULT_SCHOOL_KOP, resolveSchoolKop, schoolKopSchema } from './school-kop';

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

describe('tabel buatan dan identitas', () => {
  it('blok custom dipertahankan di posisinya, tabel tanpa blok ditambahkan, blok tanpa tabel dibuang', () => {
    const r = resolveReportLayout({
      customTables: [
        { id: 'a', columns: [{ heading: 'Predikat', weight: 1 }], rows: [['A']] },
        { id: 'b', columns: [{ heading: 'X', weight: 1 }], rows: [] },
      ],
      blocks: [
        { key: 'custom:a', visible: true, title: 'Keterangan' },
        { key: 'custom:zz', visible: true, title: null },
        { key: 'title', visible: true, title: null },
      ],
      identity: { columns: 1, fields: [{ key: 'academicYear', visible: false, label: 'TA' }] },
    });
    const keys = r.blocks.map((b) => b.key);
    expect(keys.slice(0, 2)).toEqual(['custom:a', 'title']);
    expect(keys.at(-1)).toBe('custom:b');
    expect(keys).not.toContain('custom:zz');
    expect(r.identity.columns).toBe(1);
    expect(r.identity.fields[0]).toEqual({ key: 'academicYear', visible: false, label: 'TA' });
    expect(r.identity.fields).toHaveLength(5);
  });

  it('skema menolak blok custom tanpa tabel dan logo bukan gambar', async () => {
    const { reportLayoutSchema } = await import('./report-layout');
    const bad = {
      ...DEFAULT_REPORT_LAYOUT,
      blocks: [...DEFAULT_REPORT_LAYOUT.blocks, { key: 'custom:a', visible: true, title: null }],
    };
    expect(reportLayoutSchema.safeParse(bad).success).toBe(false);
    const logo = {
      ...DEFAULT_REPORT_LAYOUT,
      kop: { ...DEFAULT_REPORT_LAYOUT.kop, secondLogo: 'data:text/html;base64,AA==' },
    };
    expect(reportLayoutSchema.safeParse(logo).success).toBe(false);
    expect(reportLayoutSchema.safeParse(DEFAULT_REPORT_LAYOUT).success).toBe(true);
    expect(DEFAULT_INTERIM_LAYOUT.identity.fields).toHaveLength(7);
  });
});

describe('kop sekolah', () => {
  it('kop tersimpan lama tetap kop sendiri, belum diatur ikut kop sekolah', () => {
    expect(resolveReportLayout(null).kop.useSchool).toBe(true);
    expect(resolveReportLayout({ kop: { line: 'double' } }).kop.useSchool).toBe(false);
    expect(resolveReportLayout({ kop: { useSchool: true } }).kop.useSchool).toBe(true);
  });

  it('kapital nama sekolah: kop lama tanpa kuncinya tetap sah dan bernilai false', () => {
    const { uppercaseName: _, ...old } = DEFAULT_SCHOOL_KOP;
    expect(schoolKopSchema.parse(old).uppercaseName).toBeUndefined();
    expect(resolveSchoolKop(old).uppercaseName).toBe(false);
    expect(resolveSchoolKop({ uppercaseName: true }).uppercaseName).toBe(true);
  });
});
