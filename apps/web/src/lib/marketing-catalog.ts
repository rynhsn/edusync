import { type CatalogItem, DEFAULT_CATALOG, DEFAULT_PRESETS } from '@edusync/contracts';
import { cache } from 'react';
import { sellablePresets } from './bundle-logic';

const API_URL = process.env.API_URL ?? 'http://localhost:4000';

export interface MarketingPreset {
  key: string;
  name: string;
  description: string;
  modules: string[];
  priceMonthly: number;
}

export interface MarketingCatalog {
  items: CatalogItem[];
  presets: MarketingPreset[];
  yearlyMonths: number;
  /** true bila API tidak terjangkau dan harga bawaan yang dipakai. */
  fallback: boolean;
}

type Plan = {
  key: string;
  name: string;
  description: string;
  modules: readonly string[];
  priceMonthly: number | null;
};

const asPresets = (plans: readonly Plan[]): MarketingPreset[] =>
  sellablePresets(plans).map(({ key, name, description, modules, priceMonthly }) => ({
    key,
    name,
    description,
    modules: [...modules],
    priceMonthly,
  }));

/** Katalog publik (GET /v1/catalog) untuk halaman harga; cadangannya katalog bawaan kontrak. */
export const getMarketingCatalog = cache(async (): Promise<MarketingCatalog> => {
  try {
    const res = await fetch(`${API_URL}/v1/catalog`, { next: { revalidate: 300 } });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { yearlyMonths: number; items: CatalogItem[]; plans: Plan[] };
    if (!Array.isArray(data.items) || data.items.length === 0) throw new Error('empty');
    return {
      items: data.items.map((i, sort) => ({ ...i, sort })),
      presets: asPresets(data.plans ?? []),
      yearlyMonths: data.yearlyMonths || 10,
      fallback: false,
    };
  } catch {
    return {
      items: DEFAULT_CATALOG.map((i, sort) => ({ ...i, sort })),
      presets: asPresets(DEFAULT_PRESETS),
      yearlyMonths: 10,
      fallback: true,
    };
  }
});
