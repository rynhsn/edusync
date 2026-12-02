import { DEFAULT_CATALOG, DEFAULT_PRESETS } from '@edusync/contracts';
import { describe, expect, it } from 'vitest';
import {
  choosePreset,
  estimate,
  parseRegisterQuery,
  registerHref,
  type Selection,
  tierForStudents,
  toggleModule,
} from './marketing-pricing';

const items = DEFAULT_CATALOG.map((c, sort) => ({ ...c, sort }));
const presets = DEFAULT_PRESETS;
const base: Selection = { students: 100, modules: [], preset: null };

describe('tierForStudents', () => {
  it('memilih tingkat terkecil yang muat', () => {
    expect(tierForStudents(items, 300)?.key).toBe('t300');
    expect(tierForStudents(items, 301)?.key).toBe('t800');
    expect(tierForStudents(items, 1500)?.key).toBe('t1500');
  });
  it('null bila melebihi semua tingkat', () => {
    expect(tierForStudents(items, 1501)).toBeNull();
  });
});

describe('estimate', () => {
  it('modul inti saja = harga dasar', () => {
    expect(estimate(items, presets, base, 'monthly', 10)?.quote.total).toBe(150_000);
  });
  it('mengalikan dengan tingkat dan menambah syarat modul', () => {
    const sel = toggleModule(base, 'exams', true, presets, items);
    const r = estimate(items, presets, { ...sel, students: 500 }, 'monthly', 10);
    // core 150k + exams 75k + grades (syarat) 100k = 325k, x1,6
    expect(r?.quote.total).toBe(520_000);
  });
  it('paket menggantikan modul inti dan isinya; tahunan = yearlyMonths', () => {
    const sel = choosePreset(base, 'dasar', presets, items);
    expect(estimate(items, presets, sel, 'monthly', 10)?.quote.total).toBe(249_000);
    expect(estimate(items, presets, sel, 'yearly', 10)?.quote.total).toBe(2_490_000);
  });
  it('paket gugur bila modul isinya dilepas', () => {
    const sel = choosePreset(base, 'lengkap', presets, items);
    expect(toggleModule(sel, 'finance', false, presets, items).preset).toBeNull();
  });
  it('null untuk murid di luar katalog', () => {
    expect(estimate(items, presets, { ...base, students: 5000 }, 'monthly', 10)).toBeNull();
  });
});

describe('register query', () => {
  it('bolak-balik href dan parse', () => {
    const sel = choosePreset(base, 'akademik', presets, items);
    const href = registerHref('t800', sel, 'yearly');
    const parsed = parseRegisterQuery(href.split('?')[1] ?? '', items, presets);
    expect(parsed).toMatchObject({ tier: 't800', preset: 'akademik', period: 'yearly' });
    expect(parsed.modules).toEqual(expect.arrayContaining(['attendance', 'grades', 'exams']));
  });
  it('membuang nilai tak dikenal', () => {
    const parsed = parseRegisterQuery('tier=x&preset=y&modules=hack,finance', items, presets);
    expect(parsed).toEqual({ tier: null, preset: null, modules: ['finance'], period: null });
  });
  it('tanpa pilihan: /register polos', () => {
    expect(registerHref(null, { modules: [], preset: null }, 'monthly')).toBe('/register');
  });
});
