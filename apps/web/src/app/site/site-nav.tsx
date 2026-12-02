'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export interface NavItem {
  href: string;
  label: string;
  /** Beranda hanya aktif pada alamat persis; lainnya juga aktif di sub-halamannya. */
  exact?: boolean;
}

/** Menu situs: baris tautan di layar lebar, tombol + panel di layar sempit. Aktif ditandai aria-current. */
export function SiteNav({
  items,
  label,
  openLabel,
  closeLabel,
}: {
  items: NavItem[];
  label: string;
  openLabel: string;
  closeLabel: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tutup panel setiap pindah halaman
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const active = (n: NavItem) => (n.exact ? pathname === n.href : pathname.startsWith(n.href));
  const link = (n: NavItem, cls: string) => (
    <Link
      key={n.href}
      href={n.href}
      aria-current={active(n) ? 'page' : undefined}
      className={`site-link ${cls} aria-[current=page]:bg-[var(--sa-soft-2)] aria-[current=page]:text-[var(--sa-text)]`}
    >
      {n.label}
    </Link>
  );

  return (
    <>
      <nav aria-label={label} className="ml-auto hidden items-center gap-1 lg:flex">
        {items.map((n) =>
          link(
            n,
            'text-muted-foreground hover:text-foreground hover:bg-[var(--sa-soft)] rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
          ),
        )}
      </nav>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="site-mobile-nav"
        aria-label={open ? closeLabel : openLabel}
        className="site-link ml-auto grid size-9 place-items-center rounded-full hover:bg-[var(--sa-soft)] lg:hidden"
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
      </button>
      {open && (
        <nav
          id="site-mobile-nav"
          aria-label={label}
          className="bg-background absolute inset-x-0 top-full grid gap-1 border-b px-4 py-3 shadow-lg lg:hidden"
        >
          {items.map((n) =>
            link(n, 'text-foreground rounded-xl px-4 py-3 font-medium hover:bg-[var(--sa-soft)]'),
          )}
        </nav>
      )}
    </>
  );
}
