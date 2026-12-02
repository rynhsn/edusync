import { siteLocaleOf } from '@edusync/contracts';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { LoginLink } from '@/app/landing/login-link';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { buttonVariants } from '@/components/ui/button';
import { copyOf } from '@/lib/marketing-copy';
import { getSiteConfig, safeHref, siteAssetUrl, socialLinks, whatsappHref } from '@/lib/site-config';
import { cn } from '@/lib/utils';
import { focusRing, MobileMenu, NavLinks } from './header-client';

const SOCIAL_LABEL = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  x: 'X',
  linkedin: 'LinkedIn',
} as const;

const footerLink = cn('hover:text-foreground rounded-sm underline-offset-4 hover:underline', focusRing);

/** Kerangka halaman pemasaran: header dengan menu, isi, dan footer kaya tautan. Dirender di server. */
export async function MarketingShell({
  children,
  fresh = false,
}: {
  children: React.ReactNode;
  fresh?: boolean;
}) {
  const [t, locale, config] = await Promise.all([
    getTranslations('landing'),
    getLocale(),
    getSiteConfig(fresh),
  ]);
  const c = copyOf(locale);
  const { content } = config;
  const l = siteLocaleOf(content, locale);
  const brand = content.brandName;
  const logo = (
    <Logo
      brand={brand}
      src={siteAssetUrl(config, 'logo')}
      srcDark={siteAssetUrl(config, 'logo') ? siteAssetUrl(config, 'logo_dark') : null}
    />
  );
  const nav = [
    { href: '/fitur', label: c.nav.features },
    { href: '/harga', label: c.nav.pricing },
    { href: '/tentang', label: c.nav.about },
    { href: '/bantuan', label: c.nav.help },
  ];
  const { email, phone, whatsapp, address } = content.contact;
  const wa = whatsappHref(whatsapp);
  const contactRows = [
    email && { key: 'email', icon: Mail, text: email, href: `mailto:${email}` },
    phone && { key: 'phone', icon: Phone, text: phone, href: `tel:${phone.replace(/[^\d+]/g, '')}` },
    whatsapp && { key: 'wa', icon: MessageCircle, text: whatsapp, href: wa },
    address && { key: 'address', icon: MapPin, text: address, href: null },
  ].filter(Boolean) as { key: string; icon: typeof Mail; text: string; href: string | null }[];
  const socials = socialLinks(content);
  const columns = [
    {
      title: c.footer.product,
      links: [
        { href: '/fitur', label: c.nav.features },
        { href: '/harga', label: c.nav.pricing },
        { href: '/register', label: c.footer.register },
      ],
    },
    {
      title: c.footer.company,
      links: [
        { href: '/tentang', label: c.nav.about },
        { href: '/kontak', label: c.nav.contact },
      ],
    },
    {
      title: c.footer.support,
      links: [
        { href: '/bantuan', label: c.nav.help },
        { href: '/bantuan-sandi', label: c.footer.passwordHelp },
        { href: '/login', label: t('login') },
      ],
    },
  ];

  return (
    <div className="bg-background text-foreground flex flex-1 flex-col overflow-x-clip">
      <a
        href="#konten"
        className="bg-primary text-primary-foreground sr-only z-50 rounded-md px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('skip')}
      </a>

      <header className="bg-background/85 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" aria-label={brand} className={cn('rounded-md', focusRing)}>
              {logo}
            </Link>
            <NavLinks items={nav} label={t('navLabel')} />
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <span className="hidden md:inline-flex">
              <LoginLink label={t('login')} signedInLabel={t('openApp')} />
            </span>
            <Link href="/register" className={cn(buttonVariants(), 'hidden md:inline-flex')}>
              {c.nav.register}
            </Link>
            <MobileMenu
              items={nav}
              label={t('navLabel')}
              openLabel={c.nav.menu}
              closeLabel={c.nav.closeMenu}
              loginLabel={t('login')}
              signedInLabel={t('openApp')}
              registerLabel={c.nav.register}
            />
          </div>
        </div>
      </header>

      <main id="konten" className="flex-1">
        {children}
      </main>

      <footer className="bg-muted/40 border-t">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)_1.3fr]">
          <div>
            {logo}
            {l.tagline && <p className="text-muted-foreground mt-3 text-sm text-pretty">{l.tagline}</p>}
            {l.footerText && <p className="text-muted-foreground mt-1 text-sm text-pretty">{l.footerText}</p>}
          </div>
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="font-heading text-sm font-semibold">{col.title}</h2>
              <ul className="text-muted-foreground mt-3 grid gap-2 text-sm">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={footerLink}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div>
            <h2 className="font-heading text-sm font-semibold">{c.footer.contactCol}</h2>
            <ul className="text-muted-foreground mt-3 grid gap-2 text-sm">
              {contactRows.map(({ key, icon: Icon, text, href }) => (
                <li key={key} className="flex items-start gap-2">
                  <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {href ? (
                    <a href={safeHref(href) ?? href} className={cn('break-words', footerLink)}>
                      {text}
                    </a>
                  ) : (
                    <span className="break-words whitespace-pre-line">{text}</span>
                  )}
                </li>
              ))}
            </ul>
            {socials.length > 0 && (
              <ul className="text-muted-foreground mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                {socials.map((s) => (
                  <li key={s.key}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className={footerLink}>
                      {SOCIAL_LABEL[s.key]}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="border-t">
          <p className="text-muted-foreground mx-auto max-w-6xl px-4 py-5 text-xs sm:px-6">
            {t('footerCopyright', { year: new Date().getFullYear(), brand })}
          </p>
        </div>
      </footer>
    </div>
  );
}
