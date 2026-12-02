import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { focusRing } from '@/components/marketing/header-client';
import { CtaBand, Faq, PageHero } from '@/components/marketing/parts';
import { copyOf } from '@/lib/marketing-copy';
import { cn } from '@/lib/utils';

export async function generateMetadata(): Promise<Metadata> {
  const c = copyOf(await getLocale()).help;
  return { title: c.metaTitle, description: c.metaDesc, alternates: { canonical: '/bantuan' } };
}

export default async function HelpPage() {
  const c = copyOf(await getLocale());
  const h = c.help;
  return (
    <>
      <PageHero title={h.title} lead={h.lead} />
      <div className="mx-auto max-w-4xl space-y-14 px-4 py-14 sm:px-6 sm:py-20">
        <ul className="grid gap-4 sm:grid-cols-3">
          {h.quick.map((q) => (
            <li key={q.href}>
              <Link
                href={q.href}
                className={cn(
                  'bg-card ring-foreground/10 hover:ring-primary/40 group block h-full rounded-2xl p-5 ring-1 transition hover:-translate-y-0.5 hover:shadow-md',
                  focusRing,
                )}
              >
                <h2 className="font-heading flex items-center justify-between font-semibold">
                  {q.t}
                  <ArrowRight
                    className="text-primary size-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </h2>
                <p className="text-muted-foreground mt-1.5 text-sm">{q.b}</p>
              </Link>
            </li>
          ))}
        </ul>

        {h.groups.map((g, i) => (
          <section key={g.t} aria-labelledby={`bantuan-${i}`}>
            <h2 id={`bantuan-${i}`} className="font-heading mb-5 text-2xl font-semibold tracking-tight">
              {g.t}
            </h2>
            <Faq items={g.items} />
          </section>
        ))}
      </div>
      <CtaBand title={h.stillTitle} body={h.stillBody} primary={c.nav.contact} primaryHref="/kontak" />
    </>
  );
}
