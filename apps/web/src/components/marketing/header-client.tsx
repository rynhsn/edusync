'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LoginLink } from '@/app/landing/login-link';
import { buttonVariants } from '@/components/ui/button';
import { useSite } from '@/lib/site';
import { cn } from '@/lib/utils';

export const focusRing = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

export interface NavItem {
  href: string;
  label: string;
}

const isActive = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/** Tautan menu utama; halaman yang sedang dibuka diberi aria-current. */
export function NavLinks({ items, label }: { items: NavItem[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="hidden items-center gap-1 text-sm md:flex">
      {items.map((item) => {
        const active = isActive(path, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-md px-3 py-1.5 font-medium transition-colors',
              active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground',
              focusRing,
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Menu ponsel: tombol buka/tutup, tutup otomatis saat pindah halaman atau menekan Escape. */
export function MobileMenu({
  items,
  label,
  openLabel,
  closeLabel,
  loginLabel,
  signedInLabel,
  registerLabel,
}: {
  items: NavItem[];
  label: string;
  openLabel: string;
  closeLabel: string;
  loginLabel: string;
  signedInLabel: string;
  registerLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  // biome-ignore lint/correctness/useExhaustiveDependencies: menutup menu setiap alamat berubah
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="menu-ponsel"
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'hover:bg-muted grid size-11 place-items-center rounded-md transition-colors',
          focusRing,
        )}
      >
        {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
      </button>
      {open && (
        <nav
          id="menu-ponsel"
          aria-label={label}
          className="bg-background absolute inset-x-0 top-full border-b px-4 py-4 shadow-lg"
        >
          <ul className="grid gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(path, item.href) ? 'page' : undefined}
                  className={cn(
                    'hover:bg-muted block rounded-md px-3 py-3 text-base font-medium',
                    isActive(path, item.href) && 'bg-accent text-accent-foreground',
                    focusRing,
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid gap-2 border-t pt-4">
            <Link href="/register" className={cn(buttonVariants({ size: 'lg' }), 'justify-center')}>
              {registerLabel}
            </Link>
            <LoginLink
              label={loginLabel}
              signedInLabel={signedInLabel}
              size="lg"
              className="justify-center"
            />
          </div>
        </nav>
      )}
    </div>
  );
}

/**
 * Halaman pemasaran hanya milik alamat utama. Dibuka dari alamat sekolah, pengunjung dipindahkan ke alamat utama
 * pada path yang sama. Isi halaman tetap dirender di server (untuk mesin pencari); pemindahan terjadi di klien.
 */
export function HostRedirect() {
  const site = useSite();
  const path = usePathname();
  useEffect(() => {
    if (site.ready && site.kind === 'school') window.location.replace(site.urlFor(null, path));
  }, [site, path]);
  return null;
}
