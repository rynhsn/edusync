import { siteLocaleOf, siteParagraphs } from '@edusync/contracts';
import { HeartHandshake, Lock, Sparkles, Wallet } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { CtaBand, PageHero, SectionHead } from '@/components/marketing/parts';
import { copyOf } from '@/lib/marketing-copy';
import { getSiteConfig } from '@/lib/site-config';

const VALUE_ICONS = [Sparkles, Lock, Wallet, HeartHandshake] as const;

export async function generateMetadata(): Promise<Metadata> {
  const c = copyOf(await getLocale()).about;
  return { title: c.metaTitle, description: c.metaDesc, alternates: { canonical: '/tentang' } };
}

export default async function AboutPage() {
  const [locale, config] = await Promise.all([getLocale(), getSiteConfig()]);
  const c = copyOf(locale);
  const a = c.about;
  const l = siteLocaleOf(config.content, locale);
  // Profil yang diisi staf platform menggantikan cerita bawaan.
  const custom = config.content.sections.about ? siteParagraphs(l.aboutBody) : [];
  const story = custom.length > 0 ? custom : a.story;

  return (
    <>
      <PageHero title={a.title} lead={a.lead} />
      <div className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <section aria-labelledby="cerita">
            <SectionHead id="cerita" title={(custom.length > 0 && l.aboutTitle) || a.storyTitle} />
            <div className="text-muted-foreground mt-5 space-y-4 text-pretty">
              {story.map((paragraph) => (
                <p key={paragraph} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
          <section aria-labelledby="misi" className="bg-accent text-accent-foreground h-fit rounded-2xl p-6">
            <h2 id="misi" className="font-heading text-xl font-semibold">
              {a.missionTitle}
            </h2>
            <p className="mt-3 text-pretty">{a.mission}</p>
          </section>
        </div>

        <section aria-labelledby="nilai">
          <SectionHead id="nilai" title={a.valuesTitle} />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {a.values.map((v, i) => {
              const Icon = VALUE_ICONS[i] ?? Sparkles;
              return (
                <li key={v.t} className="bg-card ring-foreground/10 rounded-2xl p-5 ring-1">
                  <span className="bg-primary/10 text-primary grid size-10 place-items-center rounded-xl">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-heading mt-4 font-semibold">{v.t}</h3>
                  <p className="text-muted-foreground mt-1.5 text-sm text-pretty">{v.b}</p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <CtaBand
        title={a.ctaTitle}
        body={a.ctaBody}
        primary={c.nav.register}
        secondary={c.nav.contact}
        secondaryHref="/kontak"
      />
    </>
  );
}
