import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { focusRing } from '@/components/marketing/header-client';
import { CtaBand, PageHero } from '@/components/marketing/parts';
import { buttonVariants } from '@/components/ui/button';
import { copyOf } from '@/lib/marketing-copy';
import { getSiteConfig, safeHref, socialLinks, whatsappHref } from '@/lib/site-config';
import { cn } from '@/lib/utils';

const SOCIAL_LABEL = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  x: 'X',
  linkedin: 'LinkedIn',
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const c = copyOf(await getLocale()).contact;
  return { title: c.metaTitle, description: c.metaDesc, alternates: { canonical: '/kontak' } };
}

export default async function ContactPage() {
  const [locale, t, config] = await Promise.all([getLocale(), getTranslations('landing'), getSiteConfig()]);
  const c = copyOf(locale);
  const { content } = config;
  const shown = content.sections.contact;
  const { email, phone, whatsapp, address } = content.contact;
  const wa = whatsappHref(whatsapp);
  const rows = shown
    ? ([
        email && { key: 'email', icon: Mail, label: t('contactEmail'), text: email, href: `mailto:${email}` },
        phone && {
          key: 'phone',
          icon: Phone,
          label: t('contactPhone'),
          text: phone,
          href: `tel:${phone.replace(/[^\d+]/g, '')}`,
        },
        whatsapp && { key: 'wa', icon: MessageCircle, label: t('contactWhatsapp'), text: whatsapp, href: wa },
        address && { key: 'address', icon: MapPin, label: t('contactAddress'), text: address, href: null },
      ].filter(Boolean) as {
        key: string;
        icon: typeof Mail;
        label: string;
        text: string;
        href: string | null;
      }[])
    : [];
  const socials = shown ? socialLinks(content) : [];

  return (
    <>
      <PageHero title={c.contact.title} lead={c.contact.lead}>
        {(wa || email) && (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ size: 'lg' }), 'justify-center')}
              >
                <MessageCircle className="size-4" aria-hidden />
                {c.contact.whatsappCta}
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className={cn(buttonVariants({ size: 'lg', variant: 'outline' }), 'justify-center')}
              >
                <Mail className="size-4" aria-hidden />
                {c.contact.emailCta}
              </a>
            )}
          </div>
        )}
      </PageHero>

      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        {rows.length > 0 ? (
          <>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {rows.map(({ key, icon: Icon, label, text, href }) => (
                <li key={key} className="bg-card ring-foreground/10 rounded-2xl p-5 ring-1">
                  <span className="bg-primary/10 text-primary grid size-10 place-items-center rounded-xl">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <p className="text-muted-foreground mt-4 text-xs font-medium tracking-wide uppercase">
                    {label}
                  </p>
                  {href ? (
                    <a
                      href={safeHref(href) ?? href}
                      className={cn(
                        'mt-1 block rounded-sm text-sm font-medium break-words hover:underline',
                        focusRing,
                      )}
                    >
                      {text}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm font-medium break-words whitespace-pre-line">{text}</p>
                  )}
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground mt-6 text-sm">{c.contact.hours}</p>
            {socials.length > 0 && (
              <p className="text-muted-foreground mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <span className="font-medium">{t('socialLabel')}</span>
                {socials.map((s) => (
                  <a
                    key={s.key}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      'hover:text-foreground rounded-sm underline-offset-4 hover:underline',
                      focusRing,
                    )}
                  >
                    {SOCIAL_LABEL[s.key]}
                  </a>
                ))}
              </p>
            )}
          </>
        ) : (
          <div className="bg-muted/50 rounded-2xl border border-dashed p-8 text-center">
            <p className="text-muted-foreground">{c.contact.empty}</p>
            <Link href="/bantuan" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'mt-4')}>
              {c.contact.helpLink}
            </Link>
          </div>
        )}
      </div>

      <CtaBand title={c.contact.nextTitle} body={c.contact.nextBody} primary={c.nav.register} />
    </>
  );
}
