import { isCoreModule, requirementsOf } from '@edusync/contracts';
import { Check } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { focusRing } from '@/components/marketing/header-client';
import { CtaBand, GROUP_TONE, ModuleCard, PageHero, SectionHead } from '@/components/marketing/parts';
import { moneyFormatter } from '@/components/marketing/plans';
import { getMarketingCatalog } from '@/lib/marketing-catalog';
import { copyOf, fill } from '@/lib/marketing-copy';
import { MODULE_KEYS, MODULE_SLUG, MODULES, moduleCopy, moduleFromSlug } from '@/lib/marketing-modules';
import { cn } from '@/lib/utils';

export const dynamicParams = false;

export function generateStaticParams() {
  return MODULE_KEYS.map((key) => ({ modul: MODULE_SLUG(key) }));
}

export async function generateMetadata(props: PageProps<'/fitur/[modul]'>): Promise<Metadata> {
  const { modul } = await props.params;
  const key = moduleFromSlug(modul);
  if (!key) return {};
  const [locale, tm] = await Promise.all([getLocale(), getTranslations('modules')]);
  const c = copyOf(locale);
  return {
    title: tm(key),
    description: fill(c.module.metaDesc, { name: tm(key), tagline: moduleCopy(key, locale).tagline }),
    alternates: { canonical: `/fitur/${modul}` },
  };
}

export default async function ModulePage(props: PageProps<'/fitur/[modul]'>) {
  const { modul } = await props.params;
  const key = moduleFromSlug(modul);
  if (!key) notFound();
  const [locale, tm, catalog, money] = await Promise.all([
    getLocale(),
    getTranslations('modules'),
    getMarketingCatalog(),
    moneyFormatter(),
  ]);
  const c = copyOf(locale);
  const def = MODULES[key];
  const copy = moduleCopy(key, locale);
  const Icon = def.icon;
  const core = isCoreModule(key);
  const price = catalog.items.find((i) => i.kind === 'module' && i.key === key)?.priceMonthly;
  const inPlans = catalog.presets.filter((p) => p.modules.includes(key)).map((p) => p.name);
  const needs = requirementsOf(catalog.items, key).map((k) => tm(k as never));

  return (
    <>
      <PageHero title={tm(key)} lead={copy.tagline}>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <span className={cn('grid size-12 place-items-center rounded-xl', GROUP_TONE[def.group].chip)}>
            <Icon className="size-6" aria-hidden />
          </span>
          <span className="bg-card ring-foreground/10 rounded-full px-3 py-1 text-sm ring-1">
            {core ? c.module.coreBadge : c.module.addonBadge}
          </span>
          {inPlans.length > 0 && (
            <span className="bg-accent text-accent-foreground rounded-full px-3 py-1 text-sm">
              {fill(c.module.inPlans, { plans: inPlans.join(', ') })}
            </span>
          )}
          {needs.length > 0 && (
            <span className="text-muted-foreground text-sm">
              {fill(c.module.requires, { names: needs.join(', ') })}
            </span>
          )}
          {!core && price != null && (
            <span className="text-muted-foreground text-sm">
              {fill(c.module.addonPrice, { price: money(price) })}
            </span>
          )}
        </div>
        <nav aria-label="Breadcrumb" className="text-muted-foreground mt-6 text-sm">
          <Link href="/fitur" className={cn('rounded-sm hover:underline', focusRing)}>
            {c.module.breadcrumb}
          </Link>
          <span aria-hidden> / </span>
          <span aria-current="page">{tm(key)}</span>
        </nav>
      </PageHero>

      <div className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-6 sm:py-20">
        <section aria-labelledby="manfaat">
          <SectionHead id="manfaat" title={c.module.benefitsTitle} />
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {copy.benefits.map(([title, body]) => (
              <li key={title} className="bg-card ring-foreground/10 rounded-2xl p-5 ring-1">
                <span className={cn('grid size-9 place-items-center rounded-lg', GROUP_TONE[def.group].chip)}>
                  <Check className="size-4" aria-hidden />
                </span>
                <h3 className="font-heading mt-4 font-semibold">{title}</h3>
                <p className="text-muted-foreground mt-1.5 text-sm text-pretty">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
          <section aria-labelledby="langkah">
            <SectionHead id="langkah" title={c.module.stepsTitle} />
            <ol className="mt-8 grid gap-4">
              {copy.steps.map((step, i) => (
                <li key={step} className="flex gap-4">
                  <span className="bg-primary text-primary-foreground font-heading grid size-9 shrink-0 place-items-center rounded-full font-semibold">
                    {i + 1}
                  </span>
                  <p className="pt-1.5 text-pretty">{step}</p>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="pengguna">
            <SectionHead id="pengguna" title={c.module.usersTitle} />
            <ul className="mt-8 flex flex-wrap gap-2">
              {copy.users.map((u) => (
                <li key={u} className="bg-accent text-accent-foreground rounded-full px-3.5 py-1.5 text-sm">
                  {u}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="terkait">
          <SectionHead id="terkait" title={c.module.relatedTitle} />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {def.related.map((r) => (
              <ModuleCard
                key={r}
                moduleKey={r}
                name={tm(r)}
                tagline={moduleCopy(r, locale).tagline}
                cta={c.features.learnMore}
              />
            ))}
          </ul>
        </section>
      </div>

      <CtaBand
        title={fill(c.module.ctaTitle, { name: tm(key) })}
        body={c.module.ctaBody}
        primary={c.module.ctaPrimary}
        primaryHref={core ? '/register' : `/register?modules=${key}`}
        secondary={c.module.ctaPricing}
        secondaryHref="/harga"
      />
    </>
  );
}
