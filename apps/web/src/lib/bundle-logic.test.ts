import { DEFAULT_CATALOG, DEFAULT_PRESETS } from '@edusync/contracts';
import { describe, expect, it } from 'vitest';
import { applyBundle, describeLine, keepBundle, sellablePresets } from './bundle-logic';

const akademik = DEFAULT_PRESETS.find((p) => p.key === 'akademik') as (typeof DEFAULT_PRESETS)[number];

describe('paket', () => {
  it('memilih paket menambah modulnya tanpa membuang pilihan lain', () => {
    const next = applyBundle(['finance'], akademik, DEFAULT_CATALOG);
    expect(next.sort()).toEqual(['attendance', 'exams', 'finance', 'grades', 'messaging', 'parent_portal']);
  });

  it('paket gugur bila salah satu modul isinya dilepas', () => {
    const full = applyBundle([], akademik, DEFAULT_CATALOG);
    expect(keepBundle(full, 'akademik', DEFAULT_PRESETS, DEFAULT_CATALOG)).toBe('akademik');
    expect(
      keepBundle(
        full.filter((m) => m !== 'exams'),
        'akademik',
        DEFAULT_PRESETS,
        DEFAULT_CATALOG,
      ),
    ).toBeNull();
    expect(keepBundle(full, null, DEFAULT_PRESETS, DEFAULT_CATALOG)).toBeNull();
    expect(keepBundle(full, 'tidak-ada', DEFAULT_PRESETS, DEFAULT_CATALOG)).toBeNull();
  });

  it('hanya paket berharga yang ditawarkan', () => {
    expect(sellablePresets([{ priceMonthly: 1 }, { priceMonthly: null }])).toEqual([{ priceMonthly: 1 }]);
  });
});

describe('describeLine', () => {
  const tiers = ['t300', 't800'];
  it('mengenali inti, paket, pengali, modul, dan awalan unit', () => {
    expect(describeLine({ key: 'core', name: 'Modul inti' }, tiers).kind).toBe('core');
    expect(describeLine({ key: 'preset:akademik', name: 'Paket Akademik' }, tiers)).toMatchObject({
      kind: 'bundle',
      key: 'akademik',
      name: 'Akademik',
    });
    expect(describeLine({ key: 't800', name: 'Pengali 301 sampai 800 murid ×1,6' }, tiers)).toMatchObject({
      kind: 'multiplier',
      factor: '1,6',
    });
    expect(describeLine({ key: 'finance', name: 'Keuangan sekolah' }, tiers).kind).toBe('module');
    expect(describeLine({ key: 'SMK: core', name: 'SMK: Modul inti' }, tiers)).toMatchObject({
      kind: 'core',
      prefix: 'SMK',
    });
    expect(describeLine({ key: 'finance', name: 'Kredit: Keuangan sekolah' }, tiers).credit).toBe(true);
  });
});
