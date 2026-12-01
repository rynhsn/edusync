'use client';

import { CalendarOff, Lightbulb, Medal, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { arrivedPct, byLevel, type LiveClass, leaderboard, type Seat, seats } from './class-floor-logic';
import { useLiveClasses, usePageHidden } from './live-data';

const SEAT: Record<Seat, string> = {
  present: 'bg-emerald-500',
  late: 'bg-amber-400',
  leave: 'bg-sky-400',
  absent: 'bg-rose-500',
  empty: '',
};

const LEGEND: Seat[] = ['present', 'late', 'leave', 'absent', 'empty'];
const MEDAL = ['text-amber-400', 'text-slate-400', 'text-orange-500'];

const FLOOR_CSS = `
@keyframes cf-seat { 0% { transform: scale(.2); } 70% { transform: scale(1.35); } 100% { transform: none; } }
.cf-seat { animation: cf-seat .45s ease-out both; }
@keyframes cf-bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
.cf-bounce { animation: cf-bounce 1s ease-in-out infinite; }
@keyframes cf-glow { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
.cf-glow { animation: cf-glow 2.4s ease-in-out infinite; }
.cf-board[data-paused='true'] * { animation-play-state: paused !important; }
@media (prefers-reduced-motion: reduce) { .cf-seat, .cf-bounce, .cf-glow { animation: none !important; } }
`;

/** Satu ruangan dilihat dari atas: dinding, papan tulis, kursi berwarna per status, lampu saat ada pelajaran. */
function Room({ c, closed }: { c: LiveClass; closed: boolean }) {
  const t = useTranslations('schoolMap');
  const lit = !closed && c.lesson !== null;
  const pct = arrivedPct(c);
  const list = seats(c);
  const label = [
    c.name,
    t('roomArrived', { arrived: c.present + c.late, total: c.total }),
    c.lesson ? t('roomLesson', { n: c.lesson.periodNumber, subject: c.lesson.subjectName }) : t('roomIdle'),
    c.unfilled > 0 ? t('classesUnfilled', { unfilled: c.unfilled }) : null,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Link
      href={c.unfilled > 0 ? '/lessons' : '/gate'}
      aria-label={label}
      className={cn(
        'group focus-visible:ring-ring/60 relative block rounded-2xl border-[5px] p-2 pt-3 shadow-[0_4px_0_var(--cf-wall-d)] transition-transform outline-none hover:-translate-y-1 focus-visible:ring-3 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        'border-[var(--cf-wall)]',
        lit ? 'bg-[var(--cf-floor-lit)]' : 'bg-[var(--cf-floor)]',
        closed && 'opacity-60 saturate-50',
      )}
    >
      {/* Pintu: celah di dinding bawah */}
      <span
        aria-hidden
        className="absolute -bottom-[5px] left-1/2 h-[5px] w-8 -translate-x-1/2 bg-[var(--cf-door)]"
      />
      {/* Papan nama di dinding */}
      <span
        aria-hidden
        className="bg-card absolute -top-3 left-2 rounded-md border px-1.5 text-xs leading-5 font-bold shadow-sm"
      >
        {c.name}
      </span>
      {pct !== null && (
        <span
          aria-hidden
          className={cn(
            'absolute -top-3 right-5 rounded-full px-1.5 text-[11px] leading-5 font-semibold tabular-nums shadow-sm',
            pct >= 90
              ? 'bg-emerald-500 text-white'
              : pct >= 60
                ? 'bg-amber-400 text-amber-950'
                : 'bg-card text-muted-foreground border',
          )}
        >
          {pct}%
        </span>
      )}
      {c.unfilled > 0 && !closed && (
        <span
          aria-hidden
          className="cf-bounce absolute -top-4 -right-3 grid size-6 place-items-center rounded-full bg-amber-400 text-sm font-black text-amber-950 shadow-md ring-2 ring-[var(--card)]"
        >
          !
        </span>
      )}

      {/* Papan tulis */}
      <div
        aria-hidden
        className={cn(
          'mx-auto mb-2 flex h-5 items-center justify-center gap-1 truncate rounded-sm px-1.5 text-[10px] font-medium',
          lit ? 'bg-emerald-800 text-emerald-50' : 'bg-slate-600/70 text-slate-200 dark:bg-slate-700',
        )}
      >
        {lit && c.lesson ? (
          <span className="truncate">
            {c.lesson.periodNumber}. {c.lesson.subjectName}
          </span>
        ) : (
          <span className="opacity-70">{t('roomIdleShort')}</span>
        )}
      </div>

      {/* Meja guru */}
      <span aria-hidden className="mb-1.5 ml-0.5 block h-2 w-8 rounded-sm bg-[var(--cf-desk)]" />

      {/* Meja murid: kepala berwarna menurut status, meja kosong = belum tiba */}
      {list.length > 0 ? (
        <div aria-hidden className="grid grid-cols-6 gap-x-1 gap-y-0.5">
          {list.map((kind, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: posisi kursi tetap; kunci berubah saat statusnya berubah agar beranimasi
              key={`${i}-${kind}`}
              className="flex aspect-square flex-col items-center justify-end"
            >
              {kind !== 'empty' && (
                <span
                  className={cn('cf-seat -mb-0.5 size-[58%] rounded-full ring-1 ring-black/10', SEAT[kind])}
                  style={{ animationDelay: `${(i % 12) * 25}ms` }}
                />
              )}
              <span className="h-[32%] w-full rounded-[2px] bg-[var(--cf-desk)]" />
            </span>
          ))}
        </div>
      ) : (
        <p aria-hidden className="text-muted-foreground py-3 text-center text-[11px]">
          {t('roomEmpty')}
        </p>
      )}

      {lit && (
        <Lightbulb
          aria-hidden
          className="cf-glow absolute right-1.5 bottom-1.5 size-3.5 fill-amber-300 text-amber-500"
        />
      )}
    </Link>
  );
}

/** Denah kelas hidup: tiap kelas satu ruangan; kursi terisi saat murid datang, lampu menyala saat ada pelajaran. */
export function ClassFloor({ schoolId }: { schoolId: string }) {
  const t = useTranslations('schoolMap');
  const hidden = usePageHidden();
  const q = useLiveClasses(schoolId, true);
  const data = q.data;

  if (q.isPending)
    return (
      <div className="bg-muted/60 h-72 animate-pulse rounded-3xl motion-reduce:animate-none" aria-hidden />
    );
  if (!data)
    return (
      <div
        className="bg-card flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"
        role="alert"
      >
        <span className="text-muted-foreground">{t('unavailable')}</span>
        <Button size="sm" variant="outline" onClick={() => q.refetch()}>
          {t('retry')}
        </Button>
      </div>
    );

  const closed = data.closed !== null;
  const total = data.classes.reduce((s, c) => s + c.total, 0);
  const arrived = data.classes.reduce((s, c) => s + c.present + c.late, 0);
  const running = data.classes.filter((c) => c.lesson).length;
  const top = leaderboard(data.classes);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_16rem]">
      <section
        aria-label={t('floorTitle')}
        data-paused={hidden ? 'true' : 'false'}
        className={cn(
          'cf-board relative overflow-hidden rounded-3xl border p-3 sm:p-4',
          '[--cf-wall:oklch(0.78_0.05_250)] [--cf-wall-d:oklch(0.68_0.06_250)] [--cf-floor:oklch(0.97_0.015_85)] [--cf-floor-lit:oklch(0.97_0.06_95)] [--cf-door:oklch(0.93_0.02_85)] [--cf-desk:oklch(0.82_0.07_70)]',
          'dark:[--cf-wall:oklch(0.45_0.05_250)] dark:[--cf-wall-d:oklch(0.32_0.05_250)] dark:[--cf-floor:oklch(0.27_0.02_250)] dark:[--cf-floor-lit:oklch(0.35_0.06_85)] dark:[--cf-door:oklch(0.3_0.02_250)] dark:[--cf-desk:oklch(0.5_0.06_70)]',
          'bg-[oklch(0.93_0.02_85)] bg-[radial-gradient(oklch(0.5_0.02_85/0.12)_1px,transparent_1px)] [background-size:14px_14px] dark:bg-[oklch(0.22_0.02_250)]',
        )}
      >
        <style>{FLOOR_CSS}</style>
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="bg-card flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium">
            <span
              aria-hidden
              className={cn('size-2 rounded-full', hidden ? 'bg-muted-foreground' : 'cf-glow bg-emerald-500')}
            />
            {hidden ? t('paused') : t('live')} · {data.time}
          </span>
          <span className="bg-card rounded-full border px-2.5 py-1 font-medium tabular-nums">
            {t('floorArrived', { arrived, total })}
          </span>
          {!closed && (
            <span className="bg-card rounded-full border px-2.5 py-1 font-medium tabular-nums">
              {t('floorRunning', { running })}
            </span>
          )}
          {closed && data.closed && (
            <span className="flex items-center gap-1.5 rounded-full bg-amber-400 px-2.5 py-1 font-semibold text-amber-950">
              <CalendarOff className="size-3.5" aria-hidden />
              {t('closedBanner', { title: data.closed.title })}
            </span>
          )}
        </div>

        {data.classes.length === 0 ? (
          <p className="text-muted-foreground py-10 text-center text-sm">{t('floorEmpty')}</p>
        ) : (
          <div className="grid gap-5">
            {byLevel(data.classes).map((g) => (
              <div key={g.level} className="grid gap-4">
                <h3 className="text-muted-foreground flex items-center gap-2 text-[11px] font-bold tracking-widest uppercase">
                  <span className="bg-foreground/10 h-px flex-1" aria-hidden />
                  {t('floorLevel', { level: g.level })}
                  <span className="bg-foreground/10 h-px flex-1" aria-hidden />
                </h3>
                <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 xl:grid-cols-4">
                  {g.classes.map((c) => (
                    <Room key={c.id} c={c} closed={closed} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <ul className="mt-5 flex flex-wrap gap-x-3 gap-y-1 text-[11px]" aria-label={t('legendTitle')}>
          {LEGEND.map((k) => (
            <li key={k} className="text-muted-foreground flex items-center gap-1">
              <span
                aria-hidden
                className={cn(
                  'size-2.5 rounded-full',
                  k === 'empty' ? 'h-1.5 rounded-[2px] bg-[var(--cf-desk)]' : SEAT[k],
                )}
              />
              {t(`seat_${k}`)}
            </li>
          ))}
          <li className="text-muted-foreground flex items-center gap-1">
            <span
              aria-hidden
              className="grid size-3.5 place-items-center rounded-full bg-amber-400 text-[9px] font-black text-amber-950"
            >
              !
            </span>
            {t('legendUnfilled')}
          </li>
        </ul>
      </section>

      <aside aria-labelledby="cf-top" className="bg-card h-fit rounded-3xl border p-4">
        <h2 id="cf-top" className="font-heading flex items-center gap-2 font-semibold">
          <Trophy className="size-5 fill-amber-300 text-amber-500" aria-hidden />
          {t('topTitle')}
        </h2>
        <p className="text-muted-foreground mt-0.5 text-xs">{t('topSub')}</p>
        {top.length === 0 ? (
          <p className="text-muted-foreground mt-4 text-sm">{t('topEmpty')}</p>
        ) : (
          <ol className="mt-3 grid gap-2">
            {top.map((c, i) => (
              <li key={c.id} className="bg-muted/50 flex items-center gap-3 rounded-2xl px-3 py-2">
                <Medal className={cn('size-6 shrink-0', MEDAL[i])} aria-hidden />
                <span className="min-w-0 flex-1 truncate font-semibold">{c.name}</span>
                <span className="font-heading text-sm font-bold tabular-nums">{c.pct}%</span>
              </li>
            ))}
          </ol>
        )}
      </aside>
    </div>
  );
}
