'use client';

import { type BundlePreset, bundleSavings, type CatalogItem, type QuoteLine } from '@edusync/contracts';
import { useTranslations } from 'next-intl';
import { describeLine } from '@/lib/bundle-logic';
import { cn } from '@/lib/utils';

export interface BundleOption extends BundlePreset {
  description: string;
  priceMonthly: number;
}

/** Kartu pilihan paket (bundle) dengan "Hemat Rp X". `selected` null = tanpa paket (harga per modul). */
export function BundleCards({
  idPrefix,
  bundles,
  items,
  selected,
  onSelect,
  money,
  moduleName,
}: {
  idPrefix: string;
  bundles: readonly BundleOption[];
  items: readonly CatalogItem[];
  selected: string | null;
  onSelect: (key: string | null) => void;
  money: (n: number) => string;
  moduleName: (key: string) => string;
}) {
  const t = useTranslations('bundles');
  if (bundles.length === 0) return null;
  const card = (picked: boolean) =>
    cn(
      'grid content-start gap-1 rounded-xl border p-3 text-left text-sm transition-colors',
      picked ? 'border-primary bg-accent/50 ring-primary/30 ring-2' : 'hover:bg-muted/50',
    );
  return (
    <fieldset className="grid content-start gap-2">
      <legend className="text-sm font-medium">{t('title')}</legend>
      <p className="text-muted-foreground text-xs">{t('note')}</p>
      <div className="mt-1 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          id={`${idPrefix}-bundle-none`}
          aria-pressed={selected === null}
          className={card(selected === null)}
          onClick={() => onSelect(null)}
        >
          <span className="font-medium">{t('none')}</span>
          <span className="text-muted-foreground text-xs">{t('noneHint')}</span>
        </button>
        {bundles.map((b) => {
          const save = bundleSavings(items, b);
          return (
            <button
              key={b.key}
              type="button"
              id={`${idPrefix}-bundle-${b.key}`}
              aria-pressed={selected === b.key}
              className={card(selected === b.key)}
              onClick={() => onSelect(b.key)}
              title={b.description}
            >
              <span className="font-medium">{b.name}</span>
              <span className="tabular-nums">{t('price', { price: money(b.priceMonthly) })}</span>
              {save > 0 && (
                <span className="w-fit rounded-md bg-emerald-100 px-1.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                  {t('save', { amount: money(save) })}
                </span>
              )}
              <span className="text-muted-foreground text-xs">
                {t('includes', { modules: b.modules.map(moduleName).join(', ') })}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-muted-foreground text-xs">{t('coreIncluded')}</p>
    </fieldset>
  );
}

/** Label baris penawaran dalam bahasa aktif: inti, paket, pengali tingkat, modul, kredit, dan awalan unit. */
export function useLineLabel(tierKeys: readonly string[], moduleName: (key: string) => string) {
  const t = useTranslations('bundles');
  const tm = useTranslations('modules');
  const tt = useTranslations('tiers');
  return (line: Pick<QuoteLine, 'key' | 'name'>) => {
    const info = describeLine(line, tierKeys);
    const base =
      info.kind === 'core'
        ? tm('core')
        : info.kind === 'bundle'
          ? t('line', { name: info.name })
          : info.kind === 'multiplier'
            ? t('multiplier', {
                tier: tt.has(info.key as never) ? tt(info.key as never) : info.key,
                factor: info.factor,
              })
            : moduleName(info.key);
    const labeled = info.credit ? t('credit', { name: base }) : base;
    return info.prefix ? `${info.prefix}: ${labeled}` : labeled;
  };
}
