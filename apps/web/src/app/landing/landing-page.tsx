import { siteLocaleOf } from '@edusync/contracts';
import {
  ArrowRight,
  Building2,
  Globe,
  GraduationCap,
  KeyRound,
  Landmark,
  LayoutGrid,
  MessageCircle,
  PiggyBank,
  Rocket,
  ScanLine,
  School,
  Settings2,
  ShieldCheck,
  Smartphone,
  Timer,
  Trophy,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { AppMockup } from '@/components/marketing/app-mockup';
import { focusRing } from '@/components/marketing/header-client';
import { CtaBand, ModuleCard, PlanCards, SectionHead } from '@/components/marketing/parts';
import { buildPlans } from '@/components/marketing/plans';
import { MarketingShell } from '@/components/marketing/shell';
import { buttonVariants } from '@/components/ui/button';
import { getMarketingCatalog } from '@/lib/marketing-catalog';
import { copyOf } from '@/lib/marketing-copy';
import { moduleCopy } from '@/lib/marketing-modules';
import { getSiteConfig, siteAssetUrl } from '@/lib/site-config';
import { SITE_ICON_MAP } from '@/lib/site-icons';
import { cn } from '@/lib/utils';
import { LoginLink } from './login-link';

const STEPS = [
  { key: 's1', icon: Building2 },
  { key: 's2', icon: Settings2 },
  { key: 's3', icon: Rocket },
] as const;

const AUDIENCE = [
  { key: 'a1', icon: Landmark },
  { key: 'a2', icon: School },
  { key: 'a3', icon: GraduationCap },
  { key: 'a4', icon: Wallet },
  { key: 'a5', icon: Users },
] as const;

const SECURITY = [
  { key: 'sec1', icon: ShieldCheck },
  { key: 'sec2', icon: KeyRound },
  { key: 'sec3', icon: Globe },
] as const;

const BENEFIT_ICONS = [Timer, Smartphone, ShieldCheck, PiggyBank] as const;
const FEATURE_ICONS = [LayoutGrid, Trophy, ScanLine, Globe, UserPlus, Building2] as const;
const HIGHLIGHTS = ['attendance', 'grades', 'finance', 'parent_portal', 'messaging', 'website'] as const;

/** Beranda pemasaran untuk pengunjung yang belum masuk di alamat utama. Dirender di server. */
export async function LandingPage({ fresh = false }: { fresh?: boolean } = {}) {
  const [t, tm, locale, config, catalog] = await Promise.all([
    getTranslations('landing'),
    getTranslations('modules'),
    getLocale(),
    getSiteConfig(fresh),
    getMarketingCatalog(),
  ]);
  const c = copyOf(locale);
  const { content } = config;
  const l = siteLocaleOf(content, locale);
  const show = content.sections;
  const brand = content.brandName;
  const heroImage = siteAssetUrl(config, 'hero');
  const showFeatures = show.features && content.features.length > 0;
  const plans = (await buildPlans(catalog)).slice(0, 3);

  return (
    <MarketingShell fresh={fresh}>
      <section className="relative isolate">
        <div
          aria-hidden
          className="from-accent/70 to-background absolute inset-0 -z-10 bg-gradient-to-b via-transparent"
        />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <p className="bg-accent text-accent-foreground ring-primary/20 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ring-1">
              {l.eyebrow}
            </p>
            <h1 className="font-heading mt-5 text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl">
              {l.heroTitle}
            </h1>
            <p className="text-muted-foreground mt-5 max-w-xl text-lg text-pretty">{l.heroSubtitle}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className={cn(buttonVariants({ size: 'lg' }), 'justify-center')}>
                {l.ctaPrimary}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <LoginLink
                label={l.ctaSecondary}
                signedInLabel={t('openApp')}
                size="lg"
                className="justify-center"
              />
            </div>
            <Link
              href="/fitur"
              className={cn(
                'text-primary mt-5 inline-flex items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 hover:underline',
                focusRing,
              )}
            >
              {c.home.seeFeatures}
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>

          {heroImage ? (
            <div className="bg-card ring-foreground/10 overflow-hidden rounded-2xl p-2 shadow-sm ring-1">
              {/* biome-ignore lint/performance/noImgElement: gambar unggahan staf platform dari API sendiri */}
              <img
                src={heroImage}
                alt={t('heroImageAlt', { brand })}
                className="h-auto max-h-[28rem] w-full rounded-xl object-contain"
              />
            </div>
          ) : (
            <AppMockup
              labels={{
                caption: c.home.mockLabel,
                sample: c.home.mockSample,
                attendance: c.home.mockAttendance,
                fees: c.home.mockFees,
                reports: c.home.mockReports,
                today: c.home.mockToday,
              }}
            />
          )}
        </div>
      </section>

      <section aria-labelledby="manfaat-judul" className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHead id="manfaat-judul" title={c.home.benefitsTitle} body={c.home.benefitsBody} />
          <ul className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {c.home.benefits.map((b, i) => {
              const Icon = BENEFIT_ICONS[i] ?? Timer;
              return (
                <li key={b.t}>
                  <span className="bg-primary/10 text-primary grid size-11 place-items-center rounded-xl">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-heading mt-4 font-semibold">{b.t}</h3>
                  <p className="text-muted-foreground mt-1.5 text-sm text-pretty">{b.b}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="wa-judul" className="bg-accent/40 border-y py-14 sm:py-20">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="bg-card text-accent-foreground ring-primary/20 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ring-1">
              <MessageCircle className="size-3.5" aria-hidden />
              {c.home.wa.eyebrow}
            </p>
            <h2
              id="wa-judul"
              className="font-heading mt-4 text-3xl font-semibold tracking-tight text-balance"
            >
              {c.home.wa.title}
            </h2>
            <p className="text-muted-foreground mt-3 text-pretty">{c.home.wa.body}</p>
            <figure className="mt-6 max-w-sm">
              <figcaption className="text-muted-foreground mb-2 text-xs">{c.home.wa.sampleLabel}</figcaption>
              <blockquote className="bg-card ring-foreground/10 rounded-2xl rounded-tl-sm p-4 text-sm shadow-sm ring-1">
                {c.home.wa.sample}
              </blockquote>
            </figure>
            <p className="text-muted-foreground mt-5 max-w-md text-xs text-pretty">{c.home.wa.note}</p>
            <Link
              href="/fitur/messaging"
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'mt-6')}
            >
              {c.home.wa.cta}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {c.home.wa.items.map((item) => (
              <li key={item.t} className="bg-card ring-foreground/10 rounded-2xl p-5 ring-1">
                <h3 className="font-heading font-semibold">{item.t}</h3>
                <p className="text-muted-foreground mt-1.5 text-sm text-pretty">{item.b}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {showFeatures && (
        <section aria-labelledby="fitur-judul" className="bg-muted/40 border-y py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHead id="fitur-judul" title={l.featuresTitle} body={l.featuresSubtitle} />
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {content.features.map((feature, i) => {
                const Icon = SITE_ICON_MAP[feature.icon];
                const text = feature.text[locale as 'id' | 'en' | 'su'] ?? feature.text.id;
                return (
                  // biome-ignore lint/suspicious/noArrayIndexKey: daftar statis tanpa id; urutan = identitas
                  <li key={i} className="bg-card ring-foreground/10 rounded-2xl p-5 ring-1">
                    <span className="bg-accent text-accent-foreground grid size-10 place-items-center rounded-lg">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <h3 className="font-heading mt-4 font-semibold">{text.title}</h3>
                    {text.description && (
                      <p className="text-muted-foreground mt-1.5 text-sm text-pretty">{text.description}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <section aria-labelledby="modul-judul" className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHead id="modul-judul" title={c.home.modulesTitle} body={c.home.modulesBody} />
            <Link href="/fitur" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}>
              {c.home.allFeatures}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {HIGHLIGHTS.map((key) => (
              <ModuleCard
                key={key}
                moduleKey={key}
                name={tm(key)}
                tagline={moduleCopy(key, locale).tagline}
                cta={c.features.learnMore}
              />
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="unggulan-judul" className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHead id="unggulan-judul" title={c.home.highlightsTitle} body={c.home.highlightsBody} />
          <ul className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {c.home.highlights.map((h, i) => {
              const Icon = FEATURE_ICONS[i] ?? LayoutGrid;
              return (
                <li key={h.t}>
                  <span className="bg-primary/10 text-primary grid size-11 place-items-center rounded-xl">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="font-heading mt-4 font-semibold">{h.t}</h3>
                  <p className="text-muted-foreground mt-1.5 text-sm text-pretty">{h.b}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {show.how && (
        <section aria-labelledby="cara-judul" className="bg-muted/40 border-y py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHead id="cara-judul" title={t('howTitle')} body={t('howBody')} />
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {STEPS.map(({ key, icon: Icon }, i) => (
                <li key={key} className="bg-card ring-foreground/10 rounded-2xl p-6 ring-1">
                  <div className="flex items-center justify-between">
                    <span className="bg-primary text-primary-foreground font-heading grid size-10 place-items-center rounded-full font-semibold">
                      {i + 1}
                    </span>
                    <Icon className="text-muted-foreground size-5" aria-hidden />
                  </div>
                  <h3 className="font-heading mt-4 font-semibold">{t(`${key}Title`)}</h3>
                  <p className="text-muted-foreground mt-1.5 text-sm text-pretty">{t(`${key}Body`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {show.audience && (
        <section aria-labelledby="siapa-judul" className="py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHead id="siapa-judul" title={t('audienceTitle')} />
            <ul className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
              {AUDIENCE.map(({ key, icon: Icon }) => (
                <li key={key} className="border-border border-t-2 pt-4">
                  <Icon className="text-primary size-6" aria-hidden />
                  <h3 className="font-heading mt-3 font-semibold">{t(`${key}Title`)}</h3>
                  <p className="text-muted-foreground mt-1.5 text-sm text-pretty">{t(`${key}Body`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {plans.length > 0 && (
        <section aria-labelledby="paket-judul" className="bg-muted/40 border-y py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHead id="paket-judul" title={c.home.plansTitle} body={c.home.plansBody} />
            <div className="mt-12">
              <PlanCards
                plans={plans}
                from={c.pricing.fromLabel}
                perMonth={c.home.perMonth}
                choose={c.pricing.choose}
                popularLabel={c.pricing.popular}
                includesLabel={c.pricing.includes}
              />
            </div>
            <p className="mt-8 text-center">
              <Link
                href="/harga"
                className={cn(
                  'text-primary inline-flex items-center gap-1 rounded-sm text-sm font-medium underline-offset-4 hover:underline',
                  focusRing,
                )}
              >
                {c.home.allPlans}
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </p>
          </div>
        </section>
      )}

      {show.security && (
        <section aria-labelledby="aman-judul" className="bg-primary text-primary-foreground py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="aman-judul" className="font-heading text-3xl font-semibold tracking-tight text-balance">
              {t('securityTitle')}
            </h2>
            <p className="text-primary-foreground/80 mt-3 max-w-2xl text-pretty">{t('securityBody')}</p>
            <ul className="mt-10 grid gap-4 md:grid-cols-3">
              {SECURITY.map(({ key, icon: Icon }) => (
                <li
                  key={key}
                  className="bg-primary-foreground/10 ring-primary-foreground/20 rounded-2xl p-5 ring-1"
                >
                  <Icon className="text-amber size-6" aria-hidden />
                  <h3 className="font-heading mt-3 font-semibold">{t(`${key}Title`)}</h3>
                  <p className="text-primary-foreground/80 mt-1.5 text-sm text-pretty">{t(`${key}Body`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {show.cta && (
        <CtaBand
          title={t('ctaTitle')}
          body={t('ctaBody')}
          primary={l.ctaPrimary}
          secondary={c.home.allPlans}
          secondaryHref="/harga"
        />
      )}
    </MarketingShell>
  );
}
