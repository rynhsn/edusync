import { bundleSavings } from '@edusync/contracts';
import { getLocale, getTranslations } from 'next-intl/server';
import type { MarketingCatalog } from '@/lib/marketing-catalog';
import { copyOf, fill } from '@/lib/marketing-copy';
import { presetStartPrice } from '@/lib/marketing-pricing';
import type { PlanView } from './parts';

export async function moneyFormatter() {
  const locale = await getLocale();
  const f = new Intl.NumberFormat(locale === 'su' ? 'id' : locale, {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  });
  return (n: number) => f.format(n);
}

/** Paket dari katalog menjadi data kartu; harga memakai quoteUnit lewat presetStartPrice. */
export async function buildPlans(catalog: MarketingCatalog): Promise<PlanView[]> {
  const [locale, tm, money] = await Promise.all([getLocale(), getTranslations('modules'), moneyFormatter()]);
  const c = copyOf(locale).pricing;
  const name = (key: string) =>
    tm.has(key as never) ? tm(key as never) : (catalog.items.find((i) => i.key === key)?.name ?? key);
  return catalog.presets.flatMap((p, i, all) => {
    const price = presetStartPrice(catalog.items, catalog.presets, p.key, catalog.yearlyMonths);
    if (price === null) return [];
    const saved = bundleSavings(catalog.items, p);
    return [
      {
        key: p.key,
        name: p.name,
        description: p.description,
        price: money(price),
        saving: saved > 0 ? fill(c.save, { amount: money(saved) }) : null,
        modules: [...new Set(p.modules)].map(name),
        popular: all.length === 3 && i === 1,
      },
    ];
  });
}
