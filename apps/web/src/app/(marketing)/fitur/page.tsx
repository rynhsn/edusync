import { isCoreModule } from '@edusync/contracts';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { CtaBand, ModuleCard, PageHero, SectionHead } from '@/components/marketing/parts';
import { copyOf } from '@/lib/marketing-copy';
import { MODULE_GROUPS, moduleCopy, modulesOf } from '@/lib/marketing-modules';

export async function generateMetadata(): Promise<Metadata> {
  const c = copyOf(await getLocale());
  return {
    title: c.features.metaTitle,
    description: c.features.subtitle,
    alternates: { canonical: '/fitur' },
  };
}

export default async function FeaturesPage() {
  const [locale, tm] = await Promise.all([getLocale(), getTranslations('modules')]);
  const c = copyOf(locale);
  return (
    <>
      <PageHero title={c.features.title} lead={c.features.subtitle} />
      <div className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-6 sm:py-20">
        {MODULE_GROUPS.map((group) => (
          <section key={group} aria-labelledby={`grup-${group}`}>
            <SectionHead
              id={`grup-${group}`}
              title={c.features.groups[group].t}
              body={c.features.groups[group].b}
            />
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {modulesOf(group).map((key) => (
                <ModuleCard
                  key={key}
                  moduleKey={key}
                  name={tm(key)}
                  tagline={moduleCopy(key, locale).tagline}
                  cta={c.features.learnMore}
                  {...(isCoreModule(key) ? { badge: c.features.core } : {})}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
      <CtaBand
        title={c.features.ctaTitle}
        body={c.features.ctaBody}
        primary={c.nav.register}
        secondary={c.module.ctaPricing}
        secondaryHref="/harga"
      />
    </>
  );
}
