'use client';

import { ArrowRight, ChevronDown, LayoutGrid, Map as MapIcon } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { NAV_GROUPS, useSchool } from '@/components/app-shell';
import { PageBody, PageHeader } from '@/components/page-header';
import { StaffWelcomeGate } from '@/components/role-welcome';
import { SchoolMapView } from '@/components/school-map/school-map-view';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AnnouncementsWidget } from './announcements-widget';
import { DailyMissions } from './daily-missions';
import { SchoolOnboardingCard } from './school-onboarding-card';
import { useDashboardView } from './view-mode';

/** Pilih antara peta sekolah hidup dan tampilan standar; pilihan diingat di peramban. */
export function DashboardView() {
  const t = useTranslations('dashboard');
  const { school, userName } = useSchool();
  const [view, setView] = useDashboardView();

  const toggle = (
    <fieldset className="bg-muted flex items-center gap-0.5 rounded-lg p-0.5 m-0 min-w-0 border-0">
      <legend className="sr-only">{t('viewLabel')}</legend>
      <Button
        size="sm"
        variant={view === 'map' ? 'default' : 'ghost'}
        aria-pressed={view === 'map'}
        onClick={() => setView('map')}
      >
        <MapIcon aria-hidden /> {t('viewMap')}
      </Button>
      <Button
        size="sm"
        variant={view === 'standard' ? 'default' : 'ghost'}
        aria-pressed={view === 'standard'}
        onClick={() => setView('standard')}
      >
        <LayoutGrid aria-hidden /> {t('viewStandard')}
      </Button>
    </fieldset>
  );

  return (
    <PageBody>
      <PageHeader
        title={t('greeting', { name: userName })}
        description={`${school.schoolName} · ${t(view === 'map' ? 'subtitleMap' : 'subtitle')}`}
        actions={toggle}
      />
      <StaffWelcomeGate />
      <SchoolOnboardingCard />
      <DailyMissions />
      {view === 'map' ? <SchoolMapView /> : <StandardDashboard />}
    </PageBody>
  );
}

/** Tampilan standar: pintasan menu dan daftar izin (dashboard sebelumnya). */
function StandardDashboard() {
  const t = useTranslations('dashboard');
  const tp = useTranslations('permissions');
  const tn = useTranslations('nav');
  const { school, can, hasModule } = useSchool();

  const label = (permission: string) => {
    const key = permission.replace(':', '_');
    return tp.has(key as never) ? tp(key as never) : permission;
  };

  // Pintasan ke menu yang boleh dibuka pengguna, dikelompokkan seperti menu samping.
  const groups = NAV_GROUPS.filter((g) => g.key !== null)
    .map((g) => ({
      key: g.key as NonNullable<typeof g.key>,
      items: g.items.filter(
        (n) =>
          !('settings' in n) &&
          (n.permission === null || can(n.permission)) &&
          (!('module' in n) || hasModule(n.module)),
      ),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <AnnouncementsWidget />
      {groups.map((g, gi) => (
        <section
          key={g.key}
          className="grid gap-3"
          style={{ '--h': (190 + gi * 47) % 360 } as React.CSSProperties}
        >
          <h2 className="font-heading flex items-center gap-2 text-sm font-semibold">
            <span className="size-2.5 rounded-full bg-[oklch(0.68_0.15_var(--h))]" aria-hidden />
            {tn(g.key)}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {g.items.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="group bg-card focus-visible:ring-ring/50 relative flex flex-col items-start gap-3 overflow-hidden rounded-2xl border p-4 transition-all outline-none hover:-translate-y-1 hover:border-[oklch(0.68_0.15_var(--h)/0.5)] hover:shadow-lg focus-visible:ring-3 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute -top-8 -right-8 size-24 rounded-full bg-[oklch(0.9_0.06_var(--h)/0.5)] transition-transform duration-500 group-hover:scale-125 dark:bg-[oklch(0.4_0.07_var(--h)/0.35)]"
                />
                <span className="relative grid size-12 place-items-center rounded-2xl bg-[oklch(0.92_0.07_var(--h))] text-[oklch(0.42_0.13_var(--h))] shadow-[0_3px_0_oklch(0.8_0.09_var(--h))] transition-transform group-hover:-rotate-6 group-hover:scale-110 dark:bg-[oklch(0.38_0.08_var(--h))] dark:text-[oklch(0.93_0.06_var(--h))] dark:shadow-[0_3px_0_oklch(0.28_0.06_var(--h))]">
                  <n.icon className="size-6" aria-hidden />
                </span>
                <span className="font-heading relative flex w-full items-center gap-1 text-sm leading-tight font-semibold">
                  <span className="flex-1">{tn(n.labelKey)}</span>
                  <ArrowRight className="text-muted-foreground size-4 shrink-0 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}

      {/* Daftar izin jarang dibutuhkan: dilipat agar beranda tidak kaku. */}
      <details className="group bg-card rounded-2xl border">
        <summary className="hover:bg-muted/40 flex cursor-pointer list-none items-center gap-2 rounded-2xl p-4 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span className="font-heading block font-semibold">{t('accessTitle')}</span>
            <span className="text-muted-foreground block text-sm">{t('accessDescription')}</span>
          </span>
          <ChevronDown
            className="text-muted-foreground size-4 transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <div className="px-4 pb-4">
          <div className="flex flex-wrap gap-2">
            {school.permissions.length === 0 && (
              <span className="text-muted-foreground text-sm">{t('noPermissions')}</span>
            )}
            {[...school.permissions].sort().map((p) => (
              <Badge key={p} variant="secondary">
                {label(p)}
              </Badge>
            ))}
          </div>
        </div>
      </details>
    </>
  );
}
