'use client';

import { Check, ClipboardList, DoorOpen, Star, Timer } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useSchool } from '@/components/app-shell';
import { Confetti, firstTime } from '@/components/confetti';
import { useLiveSnapshot } from '@/components/school-map/live-data';
import { cn } from '@/lib/utils';
import { dailyMissions, type MissionKey } from './missions';

const ICON: Record<MissionKey, typeof DoorOpen> = {
  arrivals: DoorOpen,
  onTime: Timer,
  lessons: ClipboardList,
};
const HUE: Record<MissionKey, string> = { arrivals: '190', onTime: '75', lessons: '290' };

/** Papan misi harian: kemajuan sekolah hari ini dibuat seperti misi game; konfeti saat semua selesai (sekali per hari). */
export function DailyMissions() {
  const t = useTranslations('dashboard');
  const { school } = useSchool();
  const snapshot = useLiveSnapshot(school.schoolId).data ?? null;
  const missions = dailyMissions(snapshot);
  const done = missions.filter((m) => m.done).length;
  const all = missions.length > 0 && done === missions.length;
  const [party, setParty] = useState(false);

  useEffect(() => {
    if (all && snapshot && firstTime(`edusync:missions:${school.schoolId}:${snapshot.date}`)) setParty(true);
  }, [all, snapshot, school.schoolId]);

  if (missions.length === 0) return null;
  const score = Math.round((missions.reduce((s, m) => s + m.progress, 0) / missions.length) * 100);

  return (
    <section
      aria-labelledby="missions-title"
      className="from-primary/15 via-card to-chart-2/15 relative overflow-hidden rounded-3xl border bg-gradient-to-br p-4 sm:p-5"
    >
      <Confetti fire={party} />
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="missions-title" className="font-heading text-lg font-semibold">
            {t('missionsTitle')}
          </h2>
          <p className="text-muted-foreground text-sm">{all ? t('missionsAllDone') : t('missionsSub')}</p>
        </div>
        <div
          className="flex items-center gap-1"
          role="img"
          aria-label={t('missionsStars', { done, total: missions.length })}
        >
          {missions.map((m, i) => (
            <Star
              key={m.key}
              aria-hidden
              style={{ animationDelay: `${i * 120}ms` }}
              className={cn(
                'size-7 transition-transform',
                m.done
                  ? 'fill-chart-2 text-chart-2 animate-[ms-pop_.5s_ease-out_both] motion-reduce:animate-none'
                  : 'text-muted-foreground/40',
              )}
            />
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div className="bg-muted h-3 flex-1 overflow-hidden rounded-full" aria-hidden>
          <div
            className="from-primary to-chart-2 h-full rounded-full bg-gradient-to-r transition-[width] duration-700 motion-reduce:transition-none"
            style={{ width: `${score}%` }}
          />
        </div>
        <span className="font-heading text-sm font-semibold tabular-nums">
          {t('missionsScore', { score })}
        </span>
      </div>

      <ul className="mt-4 grid gap-2 sm:grid-cols-3">
        {missions.map((m) => {
          const Icon = ICON[m.key];
          return (
            <li key={m.key}>
              <Link
                href={m.href}
                style={{ '--h': HUE[m.key] } as React.CSSProperties}
                className="group bg-card/80 hover:border-primary/40 focus-visible:ring-ring/50 flex h-full items-center gap-3 rounded-2xl border p-3 transition-all outline-none hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span
                  className={cn(
                    'relative grid size-11 shrink-0 place-items-center rounded-xl',
                    'bg-[oklch(0.92_0.07_var(--h))] text-[oklch(0.4_0.12_var(--h))]',
                    'dark:bg-[oklch(0.36_0.08_var(--h))] dark:text-[oklch(0.92_0.06_var(--h))]',
                  )}
                >
                  <Icon
                    className="size-5 transition-transform group-hover:scale-110 group-hover:-rotate-6"
                    aria-hidden
                  />
                  {m.done && (
                    <span className="bg-chart-5 absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full text-white ring-2 ring-[var(--card)]">
                      <Check className="size-3" strokeWidth={3} aria-hidden />
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{t(`mission_${m.key}`)}</span>
                  <span className="text-muted-foreground block text-xs">
                    {m.done ? t('missionDone') : t(`mission_${m.key}_left`, { count: m.count })}
                  </span>
                  <span className="bg-muted mt-1.5 block h-1.5 overflow-hidden rounded-full" aria-hidden>
                    <span
                      className={cn(
                        'block h-full rounded-full',
                        m.done ? 'bg-chart-5' : 'bg-[oklch(0.65_0.14_var(--h))]',
                      )}
                      style={{ width: `${Math.round(m.progress * 100)}%` }}
                    />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <style>
        {
          '@keyframes ms-pop{0%{transform:scale(.3) rotate(-30deg);opacity:0}70%{transform:scale(1.25)}100%{transform:none;opacity:1}}'
        }
      </style>
    </section>
  );
}
