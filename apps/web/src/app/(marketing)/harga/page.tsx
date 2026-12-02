import { formatFactor } from '@edusync/contracts';
import { MessageCircle } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { CtaBand, Faq, PageHero, PlanCards, SectionHead } from '@/components/marketing/parts';
import { buildPlans } from '@/components/marketing/plans';
import { PriceCalculator } from '@/components/marketing/price-calculator';
import { getMarketingCatalog } from '@/lib/marketing-catalog';
import { copyOf, fill } from '@/lib/marketing-copy';

export async function generateMetadata(): Promise<Metadata> {
  const c = copyOf(await getLocale()).pricing;
  return { title: c.metaTitle, description: c.metaDesc, alternates: { canonical: '/harga' } };
}

export default async function PricingPage() {
  const [locale, tt, catalog] = await Promise.all([
    getLocale(),
    getTranslations('tiers'),
    getMarketingCatalog(),
  ]);
  const c = copyOf(locale);
  const p = c.pricing;
  const plans = await buildPlans(catalog);
  const tiers = catalog.items.filter((i) => i.kind === 'tier').sort((a, b) => a.sort - b.sort);

  return (
    <>
      <PageHero title={p.title} lead={p.subtitle}>
        {catalog.fallback && (
          <p role="status" className="bg-amber/25 mt-6 max-w-2xl rounded-lg px-4 py-3 text-sm">
            {p.unavailable}
          </p>
        )}
      </PageHero>

      <div className="mx-auto max-w-6xl space-y-20 px-4 py-14 sm:px-6 sm:py-20">
        {plans.length > 0 && (
          <section aria-label={c.nav.pricing}>
            <PlanCards
              plans={plans}
              from={p.fromLabel}
              perMonth={p.perMonth}
              choose={p.choose}
              popularLabel={p.popular}
              includesLabel={p.includes}
              detailed
            />
            <p className="text-muted-foreground mt-5 text-center text-sm">{p.coreIncluded}</p>
            <div className="bg-accent/50 ring-primary/20 mt-8 flex flex-col items-start gap-3 rounded-2xl p-5 ring-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <MessageCircle className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
                <div>
                  <h2 className="font-heading font-semibold">{p.waTitle}</h2>
                  <p className="text-muted-foreground mt-1 text-sm text-pretty">{p.waBody}</p>
                </div>
              </div>
              <Link
                href="/fitur/messaging"
                className="text-primary shrink-0 text-sm font-medium underline-offset-4 hover:underline"
              >
                {p.waLink}
              </Link>
            </div>
          </section>
        )}

        <section aria-labelledby="tingkat-judul">
          <SectionHead id="tingkat-judul" title={p.tiersTitle} body={p.tiersBody} />
          <div className="mt-8 overflow-x-auto rounded-2xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    {p.tierColumn}
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    {p.factorColumn}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {tiers.map((tier) => (
                  <tr key={tier.key}>
                    <th scope="row" className="px-5 py-3 font-medium">
                      {tt.has(tier.key as never) ? tt(tier.key as never) : tier.name}
                    </th>
                    <td className="px-5 py-3 text-right tabular-nums">
                      ×{formatFactor(tier.priceFactor ?? 1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="hitung-judul">
          <SectionHead id="hitung-judul" title={p.calcTitle} body={p.calcBody} />
          <div className="mt-8">
            <PriceCalculator
              items={catalog.items}
              presets={catalog.presets}
              yearlyMonths={catalog.yearlyMonths}
            />
          </div>
        </section>

        <section aria-labelledby="faq-judul" className="mx-auto max-w-3xl">
          <h2 id="faq-judul" className="font-heading text-3xl font-semibold tracking-tight text-balance">
            {p.faqTitle}
          </h2>
          <div className="mt-8">
            <Faq items={p.faq.map((f) => ({ q: f.q, a: fill(f.a, { months: catalog.yearlyMonths }) }))} />
          </div>
        </section>
      </div>

      <CtaBand
        title={c.about.ctaTitle}
        body={c.about.ctaBody}
        primary={c.nav.register}
        secondary={c.contact.title}
        secondaryHref="/kontak"
      />
    </>
  );
}
