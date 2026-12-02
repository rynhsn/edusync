import { BookOpenCheck, CalendarCheck, LayoutDashboard, Megaphone, Users, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Labels {
  caption: string;
  sample: string;
  attendance: string;
  fees: string;
  reports: string;
  today: string;
}

const NAV = [LayoutDashboard, Users, CalendarCheck, BookOpenCheck, Wallet, Megaphone];
const BARS = [55, 72, 64, 88, 80, 96, 70];
const STATS = [
  { key: 'attendance', value: '96%', tone: 'bg-chart-5', pct: 96 },
  { key: 'fees', value: '82%', tone: 'bg-chart-2', pct: 82 },
  { key: 'reports', value: '74%', tone: 'bg-chart-4', pct: 74 },
] as const;
const ROWS = [
  { time: '07:30', w: 'w-32', tone: 'bg-chart-4' },
  { time: '08:15', w: 'w-24', tone: 'bg-chart-5' },
  { time: '09:30', w: 'w-28', tone: 'bg-chart-3' },
];

/** Ilustrasi dashboard dari CSS murni (tanpa gambar luar). Dekoratif; nilai di dalamnya hanya contoh. */
export function AppMockup({ labels, className }: { labels: Labels; className?: string }) {
  return (
    <figure className={cn('relative', className)}>
      <div aria-hidden className="bg-amber/30 absolute -top-6 -right-6 -z-10 size-40 rounded-full blur-3xl" />
      <div
        aria-hidden
        className="bg-primary/20 absolute -bottom-8 -left-6 -z-10 size-48 rounded-full blur-3xl"
      />
      <div
        aria-hidden
        className="bg-card ring-foreground/10 overflow-hidden rounded-2xl shadow-xl ring-1 select-none"
      >
        <div className="bg-muted/60 flex items-center gap-1.5 border-b px-4 py-2.5">
          <span className="bg-destructive/60 size-2.5 rounded-full" />
          <span className="bg-amber size-2.5 rounded-full" />
          <span className="bg-chart-5 size-2.5 rounded-full" />
          <span className="bg-background text-muted-foreground ml-3 rounded-md px-3 py-0.5 text-[10px]">
            sekolah-anda.edusync.web.id
          </span>
        </div>
        <div className="grid grid-cols-[3rem_1fr]">
          <div className="bg-sidebar flex flex-col items-center gap-3 border-r py-4">
            {NAV.map((Icon, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: ikon dekoratif statis
                key={i}
                className={cn(
                  'grid size-8 place-items-center rounded-lg',
                  i === 0 ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
                )}
              >
                <Icon className="size-4" />
              </span>
            ))}
          </div>
          <div className="space-y-4 p-4">
            <div className="flex items-center justify-between">
              <span className="bg-foreground/80 h-3 w-28 rounded-full" />
              <span className="bg-accent text-accent-foreground rounded-full px-2 py-0.5 text-[10px] font-medium">
                {labels.sample}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {STATS.map((s) => (
                <div key={s.key} className="bg-background rounded-xl border p-3">
                  <p className="text-muted-foreground truncate text-[10px]">{labels[s.key]}</p>
                  <p className="font-heading mt-1 text-xl font-semibold">{s.value}</p>
                  <div className="bg-muted mt-2 h-1.5 rounded-full">
                    <div className={cn('h-full rounded-full', s.tone)} style={{ width: `${s.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-[1.2fr_1fr] gap-3">
              <div className="bg-background rounded-xl border p-3">
                <div className="flex h-24 items-end gap-2">
                  {BARS.map((h, i) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: batang dekoratif statis
                      key={i}
                      className={cn('flex-1 rounded-t-md', i === 5 ? 'bg-primary' : 'bg-primary/25')}
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
              <div className="bg-background rounded-xl border p-3">
                <p className="text-muted-foreground text-[10px]">{labels.today}</p>
                <ul className="mt-2 space-y-2">
                  {ROWS.map((r) => (
                    <li key={r.time} className="flex items-center gap-2">
                      <span className="text-muted-foreground w-9 text-[10px] tabular-nums">{r.time}</span>
                      <span className={cn('h-2 rounded-full', r.w, r.tone)} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="sr-only">{labels.caption}</figcaption>
    </figure>
  );
}
