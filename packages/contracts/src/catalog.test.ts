import { describe, expect, it } from 'vitest';
import {
  bundleSavings,
  CORE_MODULES,
  DEFAULT_CATALOG,
  DEFAULT_PRESETS,
  formatFactor,
  isCoreModule,
  QuoteError,
  quoteUnit,
  quoteUnits,
  registrationInput,
  requirementMap,
  slugify,
  slugSchema,
  tierLimit,
  withRequirements,
} from './catalog';

describe('harga', () => {
  it('unit dengan modul inti saja', () => {
    const q = quoteUnit(DEFAULT_CATALOG, { modules: [], tier: 't300' }, 'monthly');
    expect(q.total).toBe(150_000);
    expect(q.lines).toHaveLength(1);
  });

  it('menambah modul dan tingkat siswa', () => {
    const q = quoteUnit(DEFAULT_CATALOG, { modules: ['attendance', 'grades'], tier: 't800' }, 'monthly');
    // (inti 150.000 + absensi 100.000 + nilai 100.000) x 1,6
    expect(q.total).toBe(350_000 * 1.6);
    expect(q.lines.map((l) => l.amount)).toEqual([150_000, 100_000, 100_000, 210_000]);
    expect(q.lines.at(-1)?.name).toBe('Pengali 301 sampai 800 murid ×1,6');
  });

  it('pengali tingkat 801-1.500 murid dan tahunan menjaga total bilangan bulat', () => {
    const q = quoteUnit(DEFAULT_CATALOG, { modules: ['attendance'], tier: 't1500' }, 'yearly');
    expect(q.total).toBe(250_000 * 2.5 * 10);
    expect(Number.isInteger(q.total)).toBe(true);
    expect(q.lines.map((l) => l.amount)).toEqual([1_500_000, 1_000_000, 3_750_000]);
  });

  it('pengali dibulatkan ke rupiah terdekat', () => {
    const cat = DEFAULT_CATALOG.map((c) => (c.key === 't800' ? { ...c, priceFactor: 1.33 } : c));
    const q = quoteUnit(cat, { modules: ['tahfidz'], tier: 't800' }, 'monthly');
    expect(q.total).toBe(Math.round(200_000 * 1.33));
    expect(formatFactor(1.33)).toBe('1,33');
  });

  it('tahunan membayar 10 bulan', () => {
    const monthly = quoteUnit(DEFAULT_CATALOG, { modules: ['attendance'], tier: 't300' }, 'monthly').total;
    const yearly = quoteUnit(DEFAULT_CATALOG, { modules: ['attendance'], tier: 't300' }, 'yearly').total;
    expect(yearly).toBe(monthly * 10);
  });

  it('syarat modul ditambahkan otomatis dan tidak dihitung dua kali', () => {
    expect(withRequirements(['exams']).sort()).toEqual(['exams', 'grades']);
    const q = quoteUnit(DEFAULT_CATALOG, { modules: ['exams', 'grades'], tier: 't300' }, 'monthly');
    expect(q.lines.filter((l) => l.key === 'grades')).toHaveLength(1);
    expect(q.total).toBe(150_000 + 100_000 + 75_000);
  });

  it('urutan dan duplikat modul tidak mengubah harga', () => {
    const a = quoteUnit(
      DEFAULT_CATALOG,
      { modules: ['grades', 'attendance', 'grades'], tier: 't300' },
      'monthly',
    );
    const b = quoteUnit(DEFAULT_CATALOG, { modules: ['attendance', 'grades'], tier: 't300' }, 'monthly');
    expect(a.total).toBe(b.total);
  });

  it('menolak modul atau tingkat yang tidak ada', () => {
    expect(() => quoteUnit(DEFAULT_CATALOG, { modules: ['tidak-ada'], tier: 't300' }, 'monthly')).toThrow(
      QuoteError,
    );
    expect(() => quoteUnit(DEFAULT_CATALOG, { modules: [], tier: 'raksasa' }, 'monthly')).toThrow(QuoteError);
  });

  it('beberapa unit dijumlahkan dalam satu invoice', () => {
    const q = quoteUnits(
      DEFAULT_CATALOG,
      [
        { name: 'SMP IT', modules: ['attendance'], tier: 't300' },
        { name: 'SMK', modules: ['internship'], tier: 't800' },
      ],
      'monthly',
    );
    expect(q.total).toBe(250_000 + (150_000 + 50_000 + 75_000) * 1.6);
    expect(q.lines.every((l) => l.name.startsWith('SMP IT') || l.name.startsWith('SMK'))).toBe(true);
  });
});

describe('modul inti', () => {
  it('jadwal dan pengumuman adalah modul inti, tidak dijual dan tidak ditagih', () => {
    expect([...CORE_MODULES]).toEqual(['schedule', 'announcements']);
    expect(isCoreModule('schedule')).toBe(true);
    expect(isCoreModule('attendance')).toBe(false);
    expect(DEFAULT_CATALOG.some((c) => isCoreModule(c.key))).toBe(false);
    const q = quoteUnit(DEFAULT_CATALOG, { modules: ['schedule', 'announcements'], tier: 't300' }, 'monthly');
    expect(q.total).toBe(150_000);
  });
});

describe('paket (bundle)', () => {
  const presets = DEFAULT_PRESETS;
  const opts = { presets };

  it('harga paket menggantikan modul inti dan isinya, modul lain per harga modul', () => {
    const q = quoteUnit(
      DEFAULT_CATALOG,
      {
        modules: ['attendance', 'parent_portal', 'messaging', 'grades', 'exams', 'finance'],
        tier: 't300',
        preset: 'akademik',
      },
      'monthly',
      undefined,
      opts,
    );
    expect(q.total).toBe(399_000 + 100_000);
    expect(q.lines.map((l) => l.name)).toEqual(['Paket Akademik', 'Keuangan sekolah']);
  });

  it('pengali tingkat berlaku atas total paket + tambahan (Akademik + Keuangan, 500 murid)', () => {
    const sel = {
      modules: ['grades', 'exams', 'finance', 'parent_portal', 'messaging'],
      tier: 't800',
      preset: 'akademik',
    };
    const m = quoteUnit(DEFAULT_CATALOG, sel, 'monthly', undefined, opts);
    expect(m.lines.map((l) => l.amount)).toEqual([399_000, 100_000, 299_400]);
    expect(m.total).toBe(798_400);
    const y = quoteUnit(DEFAULT_CATALOG, sel, 'yearly', undefined, opts);
    expect(y.total).toBe(7_984_000);
  });

  it('paket Dasar dan Lengkap', () => {
    const dasar = quoteUnit(
      DEFAULT_CATALOG,
      { modules: ['attendance', 'parent_portal', 'messaging'], tier: 't300', preset: 'dasar' },
      'monthly',
      undefined,
      opts,
    );
    expect(dasar.total).toBe(249_000);
    const all = DEFAULT_PRESETS.find((p) => p.key === 'lengkap')?.modules ?? [];
    const full = quoteUnit(
      DEFAULT_CATALOG,
      { modules: all, tier: 't300', preset: 'lengkap' },
      'monthly',
      undefined,
      opts,
    );
    expect(full.total).toBe(699_000);
  });

  it('menolak paket tak dikenal atau yang modulnya tidak dipilih; lenient mengabaikannya', () => {
    expect(() =>
      quoteUnit(
        DEFAULT_CATALOG,
        { modules: ['attendance'], tier: 't300', preset: 'akademik' },
        'monthly',
        undefined,
        opts,
      ),
    ).toThrow(QuoteError);
    expect(() =>
      quoteUnit(DEFAULT_CATALOG, { modules: [], tier: 't300', preset: 'nope' }, 'monthly', undefined, opts),
    ).toThrow(QuoteError);
    const lenient = quoteUnit(
      DEFAULT_CATALOG,
      { modules: ['attendance'], tier: 't300', preset: 'akademik' },
      'monthly',
      undefined,
      { presets, lenientPreset: true },
    );
    expect(lenient.total).toBe(250_000);
  });

  it('paket tanpa harga tidak memberi diskon', () => {
    const free = [{ key: 'x', name: 'X', modules: ['attendance'], priceMonthly: null }];
    const q = quoteUnit(
      DEFAULT_CATALOG,
      { modules: ['attendance'], tier: 't300', preset: 'x' },
      'monthly',
      undefined,
      { presets: free },
    );
    expect(q.total).toBe(250_000);
  });

  it('hemat paket = harga satuan inti + modul dikurangi harga paket', () => {
    const find = (k: string) => DEFAULT_PRESETS.find((p) => p.key === k) as (typeof DEFAULT_PRESETS)[number];
    expect(bundleSavings(DEFAULT_CATALOG, find('dasar'))).toBe(150_000 + 100_000 + 50_000 + 50_000 - 249_000);
    expect(bundleSavings(DEFAULT_CATALOG, find('akademik'))).toBe(
      150_000 + 100_000 + 50_000 + 50_000 + 100_000 + 75_000 - 399_000,
    );
    expect(bundleSavings(DEFAULT_CATALOG, { ...find('dasar'), priceMonthly: null })).toBe(0);
  });

  it('paket bawaan konsisten dengan katalog: modul semuanya dijual dan syaratnya ikut di dalam paket', () => {
    const sellable = new Set(DEFAULT_CATALOG.filter((c) => c.kind === 'module').map((c) => c.key));
    for (const p of DEFAULT_PRESETS) {
      expect(p.modules.every((m) => sellable.has(m))).toBe(true);
      expect(withRequirements(p.modules, DEFAULT_CATALOG).sort()).toEqual([...p.modules].sort());
    }
  });
});

describe('katalog dinamis', () => {
  const custom = [
    ...DEFAULT_CATALOG.filter((c) => c.key !== 'exams'),
    // Katalog menang atas bawaan: exams kini bergantung pada administration, bukan grades.
    {
      kind: 'module' as const,
      key: 'exams',
      name: 'Ujian',
      priceMonthly: 60_000,
      sort: 25,
      requires: ['administration'],
    },
  ];

  it('syarat dibaca dari katalog dan jatuh ke bawaan bila modul tidak ada di katalog', () => {
    expect(withRequirements(['exams'], custom).sort()).toEqual(['administration', 'exams']);
    expect(withRequirements(['exams'], []).sort()).toEqual(['exams', 'grades']);
    expect(withRequirements(['exams']).sort()).toEqual(['exams', 'grades']);
  });

  it('daftar syarat kosong di katalog melepas syarat bawaan', () => {
    const open = custom.map((c) => (c.key === 'exams' ? { ...c, requires: [] } : c));
    expect(withRequirements(['exams'], open)).toEqual(['exams']);
  });

  it('syarat berantai ditelusuri dan siklus tidak membuat perulangan tak hingga', () => {
    const chain = [
      { kind: 'module' as const, key: 'a', name: 'A', priceMonthly: 1, sort: 1, requires: ['b'] },
      { kind: 'module' as const, key: 'b', name: 'B', priceMonthly: 1, sort: 2, requires: ['c'] },
      { kind: 'module' as const, key: 'c', name: 'C', priceMonthly: 1, sort: 3, requires: ['a'] },
    ];
    expect(withRequirements(['a'], chain).sort()).toEqual(['a', 'b', 'c']);
  });

  it('harga memakai syarat dari katalog dan pengali tahunan yang diberikan', () => {
    const q = quoteUnit(custom, { modules: ['exams'], tier: 't300' }, 'monthly');
    expect(q.lines.map((l) => l.key)).toEqual(expect.arrayContaining(['administration', 'exams']));
    expect(q.lines.some((l) => l.key === 'grades')).toBe(false);
    const monthly = quoteUnit(DEFAULT_CATALOG, { modules: ['attendance'], tier: 't300' }, 'monthly').total;
    const yearly = quoteUnit(
      DEFAULT_CATALOG,
      { modules: ['attendance'], tier: 't300' },
      'yearly',
      undefined,
      { yearlyMonths: 11 },
    );
    expect(yearly.total).toBe(monthly * 11);
    expect(yearly.months).toBe(11);
    expect(
      quoteUnits(DEFAULT_CATALOG, [{ name: 'A', modules: [], tier: 't300' }], 'yearly', { yearlyMonths: 12 })
        .total,
    ).toBe(150_000 * 12);
  });

  it('requirementMap dan tierLimit', () => {
    expect(requirementMap(custom).exams).toEqual(['administration']);
    expect(requirementMap(DEFAULT_CATALOG).parent_portal).toEqual(['attendance']);
    expect(requirementMap(DEFAULT_CATALOG).attendance).toBeUndefined();
    expect(tierLimit(DEFAULT_CATALOG, 't300')).toBe(300);
    expect(tierLimit(DEFAULT_CATALOG, 't1500')).toBe(1500);
    expect(tierLimit(DEFAULT_CATALOG, 'tidak-ada')).toBeNull();
  });
});

describe('subdomain', () => {
  it('menerima format yang benar', () => {
    for (const ok of ['smk-mh', 'sman1', 'abc']) expect(slugSchema.safeParse(ok).success, ok).toBe(true);
  });

  it('menolak format salah dan nama dicadangkan', () => {
    for (const bad of ['ab', 'SMK', '-smk', 'smk-', 'smk--mh', 'smk mh', 'smk_mh', 'www', 'admin']) {
      expect(slugSchema.safeParse(bad).success, bad).toBe(false);
    }
  });

  it('slugify menghasilkan saran yang valid', () => {
    expect(slugify('SMP IT Miftahul Huda')).toBe('smp-it-miftahul-huda');
    expect(slugify('  Yayasan Pendidikan Ñandú!! ')).toBe('yayasan-pendidikan-nandu');
    expect(slugSchema.safeParse(slugify('SMK Negeri 1 Cendekia')).success).toBe(true);
  });
});

describe('input pendaftaran', () => {
  const valid = {
    foundationName: 'Yayasan Miftahul Huda',
    period: 'monthly' as const,
    units: [
      {
        name: 'SMP IT Miftahul Huda',
        slug: 'smpit-mh',
        npsn: '69999002',
        educationProfile: 'smp',
        modules: ['attendance'],
        tier: 't300',
      },
    ],
  };

  it('NPSN wajib ada di tiap unit', () => {
    const { npsn: _npsn, ...withoutNpsn } = valid.units[0] as (typeof valid.units)[number];
    expect(registrationInput.safeParse({ ...valid, units: [withoutNpsn] }).success).toBe(false);
  });

  it('jenjang wajib ada di tiap unit', () => {
    const { educationProfile: _profile, ...withoutProfile } = valid.units[0] as (typeof valid.units)[number];
    expect(registrationInput.safeParse({ ...valid, units: [withoutProfile] }).success).toBe(false);
  });

  it('menerima input yang benar', () => {
    expect(registrationInput.safeParse(valid).success).toBe(true);
  });

  it('wajib punya minimal satu unit', () => {
    expect(registrationInput.safeParse({ ...valid, units: [] }).success).toBe(false);
  });
});
