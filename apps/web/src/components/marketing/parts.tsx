import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { MODULE_SLUG, MODULES, type ModuleGroup, type ModuleKey } from '@/lib/marketing-modules';
import { cn } from '@/lib/utils';
import { focusRing } from './header-client';

/** Warna per kelompok modul: memakai warna grafik tema supaya ikut mode gelap. */
export const GROUP_TONE: Record<ModuleGroup, { chip: string; bar: string }> = {
  academic: { chip: 'bg-chart-4/15 text-chart-4', bar: 'bg-chart-4' },
  attendance: { chip: 'bg-chart-5/20 text-chart-5', bar: 'bg-chart-5' },
  finance: { chip: 'bg-chart-2/25 text-amber-foreground dark:text-chart-2', bar: 'bg-chart-2' },
  communication: { chip: 'bg-chart-3/15 text-chart-3', bar: 'bg-chart-3' },
  admin: { chip: 'bg-chart-1/15 text-chart-1', bar: 'bg-chart-1' },
};

export function PageHero({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative isolate border-b">
      <div
        aria-hidden
        className="from-accent/70 to-background absolute inset-0 -z-10 bg-gradient-to-b via-transparent"
      />
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        {eyebrow && (
          <p className="bg-accent text-accent-foreground ring-primary/20 inline-flex rounded-full px-3 py-1 text-xs font-medium ring-1">
            {eyebrow}
          </p>
        )}
        <h1 className="font-heading mt-4 max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl">
          {title}
        </h1>
        {lead && <p className="text-muted-foreground mt-5 max-w-2xl text-lg text-pretty">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

export function SectionHead({ id, title, body }: { id: string; title: string; body?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 id={id} className="font-heading text-3xl font-semibold tracking-tight text-balance">
        {title}
      </h2>
      {body && <p className="text-muted-foreground mt-3 text-pretty">{body}</p>}
    </div>
  );
}

/** Kartu modul yang menaut ke /fitur/[modul]. */
export function ModuleCard({
  moduleKey,
  name,
  tagline,
  cta,
  badge,
}: {
  moduleKey: ModuleKey;
  name: string;
  tagline: string;
  cta: string;
  badge?: string;
}) {
  const def = MODULES[moduleKey];
  const Icon = def.icon;
  return (
    <li>
      <Link
        href={`/fitur/${MODULE_SLUG(moduleKey)}`}
        className={cn(
          'bg-card ring-foreground/10 group hover:ring-primary/40 flex h-full flex-col rounded-2xl p-5 ring-1 transition hover:-translate-y-0.5 hover:shadow-md',
          focusRing,
        )}
      >
        <span className={cn('grid size-11 place-items-center rounded-xl', GROUP_TONE[def.group].chip)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <h3 className="font-heading mt-4 flex flex-wrap items-center gap-2 font-semibold">
          {name}
          {badge && (
            <span className="bg-amber/30 text-amber-foreground dark:text-amber rounded-full px-2 py-0.5 text-[11px] font-medium">
              {badge}
            </span>
          )}
        </h3>
        <p className="text-muted-foreground mt-1.5 flex-1 text-sm text-pretty">{tagline}</p>
        <span className="text-primary mt-4 inline-flex items-center gap-1 text-sm font-medium">
          {cta}
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </span>
      </Link>
    </li>
  );
}

export function CtaBand({
  title,
  body,
  primary,
  primaryHref = '/register',
  secondary,
  secondaryHref,
}: {
  title: string;
  body: string;
  primary: string;
  primaryHref?: string;
  secondary?: string;
  secondaryHref?: string;
}) {
  return (
    <section aria-label={title} className="px-4 py-14 sm:px-6 sm:py-20">
      <div className="bg-primary text-primary-foreground relative mx-auto max-w-5xl overflow-hidden rounded-3xl px-6 py-12 text-center sm:px-12">
        <div aria-hidden className="bg-amber/25 absolute -top-16 -right-10 size-56 rounded-full blur-3xl" />
        <h2 className="font-heading relative text-3xl font-semibold tracking-tight text-balance">{title}</h2>
        <p className="text-primary-foreground/80 relative mx-auto mt-3 max-w-xl text-pretty">{body}</p>
        <div className="relative mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={primaryHref}
            className={cn(
              buttonVariants({ size: 'lg' }),
              'bg-amber text-amber-foreground hover:bg-amber/90 justify-center',
            )}
          >
            {primary}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          {secondary && secondaryHref && (
            <Link
              href={secondaryHref}
              className={cn(
                buttonVariants({ size: 'lg', variant: 'outline' }),
                'border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 justify-center bg-transparent hover:text-primary-foreground dark:bg-transparent',
              )}
            >
              {secondary}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

/** Tanya-jawab dengan <details>: bisa dipakai keyboard dan pembaca layar tanpa JavaScript. */
export function Faq({ items }: { items: readonly { q: string; a: string }[] }) {
  return (
    <div className="divide-y rounded-2xl border">
      {items.map((item) => (
        <details key={item.q} className="group px-5 py-4">
          <summary
            className={cn(
              'flex cursor-pointer list-none items-center justify-between gap-4 rounded-md font-medium [&::-webkit-details-marker]:hidden',
              focusRing,
            )}
          >
            {item.q}
            <span
              aria-hidden
              className="text-muted-foreground text-xl leading-none transition-transform group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="text-muted-foreground mt-3 text-sm text-pretty">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

export interface PlanView {
  key: string;
  name: string;
  description: string;
  /** Harga per bulan pada tingkat murid terkecil. */
  price: string;
  saving: string | null;
  modules: string[];
  popular: boolean;
}

/** Kartu paket (server). `detailed` menampilkan daftar isi paket. */
export function PlanCards({
  plans,
  from,
  perMonth,
  choose,
  popularLabel,
  includesLabel,
  detailed = false,
}: {
  plans: PlanView[];
  from: string;
  perMonth: string;
  choose: string;
  popularLabel: string;
  includesLabel: string;
  detailed?: boolean;
}) {
  return (
    <ul className="grid gap-5 md:grid-cols-3">
      {plans.map((p) => (
        <li
          key={p.key}
          className={cn(
            'bg-card relative flex flex-col rounded-2xl p-6 ring-1',
            p.popular ? 'ring-primary shadow-lg ring-2' : 'ring-foreground/10',
          )}
        >
          {p.popular && (
            <span className="bg-amber text-amber-foreground absolute -top-3 left-6 rounded-full px-3 py-0.5 text-xs font-semibold">
              {popularLabel}
            </span>
          )}
          <h3 className="font-heading text-xl font-semibold">{p.name}</h3>
          <p className="text-muted-foreground mt-1 text-sm text-pretty">{p.description}</p>
          <p className="text-muted-foreground mt-5 text-xs">{from}</p>
          <p className="font-heading text-3xl font-semibold tabular-nums">
            {p.price}
            <span className="text-muted-foreground text-sm font-normal"> {perMonth}</span>
          </p>
          {p.saving && (
            <p className="bg-chart-5/20 mt-2 w-fit rounded-full px-2.5 py-0.5 text-xs font-medium">
              {p.saving}
            </p>
          )}
          {detailed && (
            <div className="mt-5 flex-1 border-t pt-4">
              <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                {includesLabel}
              </p>
              <ul className="mt-2 grid gap-1.5 text-sm">
                {p.modules.map((m) => (
                  <li key={m} className="flex gap-2">
                    <Check className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
                    {m}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link
            href={`/register?preset=${p.key}`}
            className={cn(
              buttonVariants({ size: 'lg', variant: p.popular ? 'default' : 'outline' }),
              'mt-6 justify-center',
            )}
          >
            {choose}
          </Link>
        </li>
      ))}
    </ul>
  );
}
