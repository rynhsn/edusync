'use client';

import { type BillingPeriod, type CatalogItem, withRequirements } from '@edusync/contracts';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { BundleCards, type BundleOption, useLineLabel } from '@/components/bundle-cards';
import { buttonVariants } from '@/components/ui/button';
import { copyOf, fill } from '@/lib/marketing-copy';
import { choosePreset, estimate, registerHref, type Selection, toggleModule } from '@/lib/marketing-pricing';
import { cn } from '@/lib/utils';
import { focusRing } from './header-client';

/** Kalkulator harga: jumlah murid + paket/modul menjadi perkiraan, memakai quoteUnit yang sama dengan pendaftaran. */
export function PriceCalculator({
  items,
  presets,
  yearlyMonths,
  initialPreset = null,
}: {
  items: CatalogItem[];
  presets: BundleOption[];
  yearlyMonths: number;
  initialPreset?: string | null;
}) {
  const locale = useLocale();
  const c = copyOf(locale).pricing;
  const tm = useTranslations('modules');
  const tt = useTranslations('tiers');
  const tr = useTranslations('register');
  const [sel, setSel] = useState<Selection>(() =>
    initialPreset
      ? choosePreset({ students: 200, modules: [], preset: null }, initialPreset, presets, items)
      : { students: 200, modules: [], preset: null },
  );
  const [studentsText, setStudentsText] = useState('200');
  const [period, setPeriod] = useState<BillingPeriod>('monthly');

  const money = useMemo(
    () =>
      new Intl.NumberFormat(locale === 'su' ? 'id' : locale, {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }),
    [locale],
  );
  const modules = items.filter((i) => i.kind === 'module');
  const moduleName = (key: string) =>
    tm.has(key as never) ? tm(key as never) : (items.find((i) => i.key === key)?.name ?? key);
  const lineLabel = useLineLabel(
    items.filter((i) => i.kind === 'tier').map((i) => i.key),
    moduleName,
  );
  const effective = useMemo(() => withRequirements(sel.modules, items), [sel.modules, items]);
  const result = useMemo(
    () => estimate(items, presets, sel, period, yearlyMonths),
    [items, presets, sel, period, yearlyMonths],
  );
  const tierName = result
    ? tt.has(result.tier.key as never)
      ? tt(result.tier.key as never)
      : result.tier.name
    : '';

  const onStudents = (text: string) => {
    setStudentsText(text);
    const n = Number.parseInt(text, 10);
    if (Number.isFinite(n) && n > 0) setSel((s) => ({ ...s, students: n }));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="bg-card ring-foreground/10 grid content-start gap-6 rounded-2xl p-5 ring-1 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <label htmlFor="calc-murid" className="text-sm font-medium">
              {c.students}
            </label>
            <input
              id="calc-murid"
              type="number"
              inputMode="numeric"
              min={1}
              value={studentsText}
              onChange={(e) => onStudents(e.target.value)}
              className={cn(
                'border-input bg-background h-10 w-full rounded-lg border px-3 text-sm',
                focusRing,
                'focus-visible:border-ring',
              )}
            />
          </div>
          <fieldset className="grid gap-1.5">
            <legend className="text-sm font-medium">{c.period}</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['monthly', 'yearly'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={period === p}
                  onClick={() => setPeriod(p)}
                  className={cn(
                    'h-10 rounded-lg border text-sm font-medium transition-colors',
                    period === p ? 'border-primary bg-accent/60 ring-primary/30 ring-2' : 'hover:bg-muted/60',
                    focusRing,
                  )}
                >
                  {p === 'monthly' ? c.monthly : c.yearly}
                </button>
              ))}
            </div>
            {period === 'yearly' && (
              <p className="text-muted-foreground text-xs">{fill(c.yearlyNote, { months: yearlyMonths })}</p>
            )}
          </fieldset>
        </div>

        <BundleCards
          idPrefix="calc"
          bundles={presets}
          items={items}
          selected={sel.preset}
          onSelect={(key) => setSel((s) => choosePreset(s, key, presets, items))}
          money={(n) => money.format(n)}
          moduleName={moduleName}
        />

        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">{tr('modulesTitle')}</legend>
          <ul className="grid gap-2 sm:grid-cols-2">
            {modules.map((m) => {
              const checked = effective.includes(m.key);
              const forced = checked && !sel.modules.includes(m.key);
              return (
                <li key={m.key}>
                  <label
                    className={cn(
                      'flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm has-[:checked]:border-primary/50 has-[:checked]:bg-accent/40 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
                      forced && 'cursor-default opacity-80',
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        className="accent-primary size-4 outline-none"
                        checked={checked}
                        disabled={forced}
                        onChange={(e) =>
                          setSel((s) => toggleModule(s, m.key, e.target.checked, presets, items))
                        }
                      />
                      {moduleName(m.key)}
                    </span>
                    <span className="text-muted-foreground text-xs tabular-nums">
                      {money.format(m.priceMonthly)}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      </div>

      <aside
        aria-live="polite"
        className="bg-primary text-primary-foreground h-fit rounded-2xl p-6 lg:sticky lg:top-24"
      >
        <p className="text-primary-foreground/80 text-sm">{c.estimate}</p>
        {result ? (
          <>
            <p className="font-heading mt-2 text-4xl font-semibold tabular-nums">
              {money.format(result.quote.total)}
            </p>
            <p className="text-primary-foreground/80 text-sm">
              {period === 'yearly' ? c.perPeriodYearly : c.perPeriodMonthly}
            </p>
            <p className="text-primary-foreground/80 mt-3 text-xs">{fill(c.tierUsed, { tier: tierName })}</p>
            <ul className="border-primary-foreground/20 mt-4 grid gap-1.5 border-t pt-4 text-sm">
              {result.quote.lines.map((line) => (
                <li key={line.key} className="flex justify-between gap-3">
                  <span className="text-primary-foreground/90">{lineLabel(line)}</span>
                  <span className="tabular-nums">{money.format(line.amount)}</span>
                </li>
              ))}
            </ul>
            <Link
              href={registerHref(result.tier.key, sel, period)}
              className={cn(
                buttonVariants({ size: 'lg' }),
                'bg-amber text-amber-foreground hover:bg-amber/90 mt-6 w-full justify-center',
              )}
            >
              {c.calcCta}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <p className="text-primary-foreground/70 mt-3 text-xs text-pretty">{c.calcNote}</p>
          </>
        ) : (
          <>
            <p className="mt-3 text-sm text-pretty">{c.tooMany}</p>
            <Link
              href="/kontak"
              className={cn(
                buttonVariants({ size: 'lg' }),
                'bg-amber text-amber-foreground hover:bg-amber/90 mt-6 w-full justify-center',
              )}
            >
              {c.contactCta}
            </Link>
          </>
        )}
      </aside>
    </div>
  );
}
