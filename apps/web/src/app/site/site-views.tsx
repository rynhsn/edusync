import {
  ArrowRight,
  CalendarDays,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  Quote,
} from 'lucide-react';
import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/config';
import { excerpt, mapEmbedSrc, paragraphs, safeHttpUrl, telLink, whatsappLink } from '@/lib/announcements';
import { groupByMonth } from '@/lib/site-agenda';
import type { SiteLinks } from '@/lib/site-links';
import type { PublicItem, SiteHome } from '@/lib/site-public';
import { SiteGallery } from './site-gallery';
import { AgendaRow, ContactRow, EmptyBox, HeroArt, NewsCard, shortMonth } from './site-ui';

/* ---------- Potongan bersama ---------- */

function SectionHead({
  eyebrow,
  title,
  subtitle,
  id,
  href,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  id: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="site-eyebrow">{eyebrow}</p>
        <h2 id={id} className="font-heading mt-1 text-3xl font-bold tracking-tight">
          {title}
        </h2>
        {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="site-link inline-flex items-center gap-1 font-semibold text-[var(--sa-text)]"
        >
          {linkLabel} <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

/** Kepala halaman dalam (selain beranda): judul besar di atas pita aksen lembut. */
function PageHead({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <header className="border-b bg-[var(--sa-soft)]">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="site-eyebrow">{eyebrow}</p>
        <h1 className="font-heading mt-1 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          {title}
        </h1>
        {subtitle && <p className="text-muted-foreground mt-2 max-w-2xl text-lg text-pretty">{subtitle}</p>}
      </div>
    </header>
  );
}

const wrap = 'mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-14';

function PrincipalPhoto({ url, name, size }: { url?: string | null; name: string; size: string }) {
  return url ? (
    // biome-ignore lint/performance/noImgElement: foto dari API sendiri.
    <img src={url} alt={name} className={`${size} shrink-0 rounded-2xl object-cover shadow-md`} />
  ) : (
    <span
      aria-hidden
      className={`${size} grid shrink-0 place-items-center rounded-2xl bg-[var(--sa-soft-2)] text-[var(--sa-text)]`}
    >
      <Quote className="size-1/3" />
    </span>
  );
}

function missionLinesOf(mission: string | null) {
  return (mission ?? '')
    .split(/\n+/)
    .map((l) => l.replace(/^[-*•\d.)\s]+/, '').trim())
    .filter(Boolean);
}

/** Alamat, telepon, email, WhatsApp, dan peta. Dipakai di Kontak dan teaser beranda. */
async function ContactBlock({ data }: { data: SiteHome }) {
  const t = await getTranslations('site');
  const { school, profile } = data;
  const wa = whatsappLink(profile.whatsapp);
  const tel = telLink(profile.phone);
  const mapSrc = mapEmbedSrc(profile.mapUrl);
  const mapLink = safeHttpUrl(profile.mapUrl);
  const site = safeHttpUrl(profile.website);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <ul className="grid content-start gap-3">
        {profile.address && (
          <ContactRow icon={<MapPin className="size-5" aria-hidden />} label={t('address')}>
            <span className="whitespace-pre-line">{profile.address}</span>
          </ContactRow>
        )}
        {profile.phone && (
          <ContactRow icon={<Phone className="size-5" aria-hidden />} label={t('phone')}>
            {tel ? (
              <a href={tel} className="site-link underline-offset-4 hover:underline">
                {profile.phone}
              </a>
            ) : (
              profile.phone
            )}
          </ContactRow>
        )}
        {profile.fax && (
          <ContactRow icon={<Printer className="size-5" aria-hidden />} label={t('fax')}>
            {profile.fax}
          </ContactRow>
        )}
        {profile.email && (
          <ContactRow icon={<Mail className="size-5" aria-hidden />} label={t('email')}>
            <a
              href={`mailto:${profile.email}`}
              className="site-link break-all underline-offset-4 hover:underline"
            >
              {profile.email}
            </a>
          </ContactRow>
        )}
        {site && (
          <ContactRow icon={<Globe className="size-5" aria-hidden />} label={t('website')}>
            <a
              href={site}
              target="_blank"
              rel="noopener noreferrer"
              className="site-link break-all underline-offset-4 hover:underline"
            >
              {profile.website}
            </a>
          </ContactRow>
        )}
        {profile.whatsapp && (
          <ContactRow icon={<MessageCircle className="size-5" aria-hidden />} label={t('whatsapp')}>
            {wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="site-btn !min-h-9 !px-4 !py-1.5 !text-sm"
              >
                {t('chatWhatsapp')}
              </a>
            ) : (
              profile.whatsapp
            )}
          </ContactRow>
        )}
      </ul>
      {(mapSrc || mapLink) && (
        <div className="site-card overflow-hidden">
          {mapSrc ? (
            <iframe
              src={mapSrc}
              title={t('mapTitle', { name: school.name })}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full border-0"
            />
          ) : (
            <div className="grid aspect-[4/3] place-items-center gap-3 bg-[var(--sa-soft-2)] p-6 text-center">
              <MapPin className="size-10 text-[var(--sa-text)]" aria-hidden />
              <a href={mapLink as string} target="_blank" rel="noopener noreferrer" className="site-btn">
                {t('openMap')}
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Beranda ---------- */

export async function SiteHomeView({ data, links }: { data: SiteHome; links: SiteLinks }) {
  const t = await getTranslations('site');
  const locale = (await getLocale()) as Locale;
  const { school, profile, admission, announcements, agenda } = data;
  const gallery = data.gallery ?? [];
  const stats = [
    { label: t('statsStudents'), value: data.stats?.students ?? 0 },
    { label: t('statsTeachers'), value: data.stats?.teachers ?? 0 },
    { label: t('statsClasses'), value: data.stats?.classes ?? 0 },
  ].filter((s) => s.value > 0);
  const applyOpen = admission.enabled && admission.openLevels.length > 0;
  const [featured, ...restNews] = announcements;
  const upcoming = agenda.filter((a) => a.eventDate);
  const nextAgenda = upcoming[0];
  const cover = profile.coverUrl;
  const hasContact = !!(
    profile.address ||
    profile.phone ||
    profile.email ||
    profile.whatsapp ||
    safeHttpUrl(profile.mapUrl)
  );
  const delay = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties;

  return (
    <>
      {/* Hero */}
      <section className="site-hero" aria-labelledby="site-title">
        {cover ? (
          <>
            {/* biome-ignore lint/performance/noImgElement: foto sampul dari API sendiri. */}
            <img
              src={cover}
              alt=""
              fetchPriority="high"
              className="absolute inset-0 -z-10 size-full object-cover"
            />
            <span
              aria-hidden
              className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/45 to-black/30"
            />
          </>
        ) : (
          <>
            <span className="site-blob site-float-slow -top-24 -right-20 size-72" aria-hidden />
            <span className="site-blob -bottom-28 left-1/4 size-64 opacity-60" aria-hidden />
          </>
        )}
        <div
          className={`mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 ${
            cover ? 'min-h-[26rem] content-end text-white lg:py-28' : 'lg:grid-cols-[1.15fr_1fr] lg:py-28'
          }`}
        >
          <div className="grid gap-6">
            <div className="site-rise flex flex-wrap items-center gap-2">
              <span className="site-chip">{t('heroBadge')}</span>
              {applyOpen && (
                <span className="site-chip">
                  <span className="site-pulse" aria-hidden /> {t('admissionOpen')}
                </span>
              )}
            </div>
            <h1
              id="site-title"
              style={delay(80)}
              className="font-heading site-rise text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-6xl"
            >
              {school.name}
            </h1>
            <p
              style={delay(160)}
              className={`site-rise max-w-xl text-lg text-pretty sm:text-xl ${cover ? 'text-white/90' : 'text-muted-foreground'}`}
            >
              {profile.tagline ?? t('heroDefaultTagline')}
            </p>
            <div style={delay(240)} className="site-rise flex flex-wrap gap-3">
              {applyOpen && (
                <Link href={links.admission} className="site-btn">
                  {t('apply')} <ArrowRight className="size-4" aria-hidden />
                </Link>
              )}
              <a
                href={links.login}
                className={`site-btn-ghost ${cover ? '!border-white/60 !bg-white/10 !text-white hover:!bg-white/20' : ''}`}
              >
                {t('login')}
              </a>
            </div>
            {applyOpen && (
              <p
                style={delay(300)}
                className={`site-rise text-sm ${cover ? 'text-white/80' : 'text-muted-foreground'}`}
              >
                {t('admissionLevels', { levels: admission.openLevels.join(', ') })}
              </p>
            )}
          </div>
          {!cover && (
            <div className="relative mx-auto w-full max-w-md" aria-hidden={!nextAgenda}>
              <HeroArt />
              {nextAgenda?.eventDate && (
                <Link
                  href={`${links.news}/${nextAgenda.id}`}
                  className="site-card site-float absolute -bottom-4 left-0 flex max-w-[78%] items-center gap-3 p-3 shadow-lg sm:left-4"
                >
                  <div className="site-date" aria-hidden>
                    <b>{nextAgenda.eventDate.slice(8, 10).replace(/^0/, '')}</b>
                    <span>{shortMonth(locale, nextAgenda.eventDate)}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="site-eyebrow">{t('navAgenda')}</p>
                    <p className="font-heading line-clamp-2 text-sm font-semibold">{nextAgenda.title}</p>
                  </div>
                </Link>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Angka */}
      {stats.length > 0 && (
        <section aria-label={t('heroBadge')} className="border-b bg-[var(--sa-soft)]">
          <dl className="mx-auto grid w-full max-w-6xl grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-6 px-4 py-8 text-center sm:px-6">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="text-muted-foreground text-sm font-medium">{s.label}</dt>
                <dd className="font-heading text-4xl font-bold tracking-tight text-[var(--sa-text)]">
                  {s.value.toLocaleString(locale === 'en' ? 'en' : 'id')}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Sambutan */}
      {profile.principalMessage && (
        <section className={wrap} aria-labelledby="principal-h">
          <div className="site-card site-feature grid items-center gap-6 p-6 sm:grid-cols-[auto_1fr] sm:p-8">
            <PrincipalPhoto
              url={profile.principalPhotoUrl}
              name={profile.principalName ?? t('principalRole')}
              size="size-32 sm:size-44"
            />
            <div>
              <p className="site-eyebrow">{t('principalTitle')}</p>
              <h2 id="principal-h" className="sr-only">
                {t('principalTitle')}
              </h2>
              <p className="mt-2 text-lg text-pretty">{excerpt(profile.principalMessage, 260)}</p>
              <p className="font-heading mt-3 font-semibold">
                {profile.principalName ?? t('principalRole')}
                {profile.principalName && (
                  <span className="text-muted-foreground block text-sm font-normal">
                    {t('principalRole')}
                  </span>
                )}
              </p>
              <Link
                href={links.profile}
                className="site-link mt-3 inline-flex items-center gap-1 font-semibold text-[var(--sa-text)]"
              >
                {t('readFullGreeting')} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Berita */}
      <section className={wrap} aria-labelledby="news-h">
        <SectionHead
          id="news-h"
          eyebrow={t('navNews')}
          title={t('newsTitle')}
          subtitle={t('newsSubtitle')}
          href={announcements.length > 0 ? links.news : undefined}
          linkLabel={t('allNews')}
        />
        {featured ? (
          <div className="grid gap-4 md:grid-cols-3">
            <NewsCard item={featured} href={`${links.news}/${featured.id}`} featured delay={0} />
            {restNews.slice(0, 4).map((n, i) => (
              <NewsCard key={n.id} item={n} href={`${links.news}/${n.id}`} delay={(i + 1) * 90} />
            ))}
          </div>
        ) : (
          <EmptyBox text={t('newsEmpty')} />
        )}
      </section>

      {/* Agenda */}
      {upcoming.length > 0 && (
        <section className="bg-[var(--sa-soft)] py-14" aria-labelledby="agenda-h">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <p className="site-eyebrow">{t('navAgenda')}</p>
              <h2 id="agenda-h" className="font-heading mt-1 text-3xl font-bold tracking-tight">
                {t('agendaTitle')}
              </h2>
              <p className="text-muted-foreground mt-1">{t('agendaSubtitle')}</p>
              <Link
                href={links.agenda}
                className="site-link mt-4 inline-flex items-center gap-1 font-semibold text-[var(--sa-text)]"
              >
                {t('metaAgenda')} <ArrowRight className="size-4" aria-hidden />
              </Link>
              <CalendarDays
                className="mt-6 hidden size-16 text-[var(--sa)] opacity-40 lg:block"
                aria-hidden
              />
            </div>
            <ol className="site-timeline grid gap-3">
              {upcoming.slice(0, 5).map((a, i) => (
                <AgendaRow key={a.id} item={a} href={`${links.news}/${a.id}`} delay={i * 80} />
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Galeri */}
      {gallery.length > 0 && (
        <section className={wrap} aria-labelledby="gallery-h">
          <SectionHead
            id="gallery-h"
            eyebrow={t('navGallery')}
            title={t('galleryTitle')}
            subtitle={t('gallerySubtitle', { name: school.name })}
            href={links.gallery}
            linkLabel={t('allPhotos')}
          />
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {gallery.slice(0, 6).map((g) => (
              <li key={g.id}>
                <Link
                  href={links.gallery}
                  className="site-card block aspect-square overflow-hidden !rounded-2xl"
                >
                  {/* biome-ignore lint/performance/noImgElement: foto dari API sendiri. */}
                  <img src={g.url} alt={g.caption ?? ''} loading="lazy" className="size-full object-cover" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Kontak */}
      {hasContact && (
        <section className="bg-[var(--sa-soft)] py-14" aria-labelledby="contact-h">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <SectionHead
              id="contact-h"
              eyebrow={t('navContact')}
              title={t('contactTitle')}
              subtitle={t('contactSubtitle')}
              href={links.contact}
              linkLabel={t('contactFull')}
            />
            <ContactBlock data={data} />
          </div>
        </section>
      )}
    </>
  );
}

/* ---------- Profil ---------- */

export async function ProfileView({ data }: { data: SiteHome }) {
  const t = await getTranslations('site');
  const { school, profile } = data;
  const about = paragraphs(profile.about);
  const mission = missionLinesOf(profile.mission);
  const message = paragraphs(profile.principalMessage);
  return (
    <>
      <PageHead
        eyebrow={t('navProfile')}
        title={t('profileTitle')}
        subtitle={t('profileSubtitle', { name: school.name })}
      />
      <div className={wrap}>
        {(about.length > 0 || profile.vision || mission.length > 0) && (
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
            <section aria-labelledby="about-h">
              <h2 id="about-h" className="font-heading mb-4 text-2xl font-bold tracking-tight">
                {t('aboutTitle')}
              </h2>
              <div className="site-prose text-lg">
                {about.map((p, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: paragraf statis
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
            <div className="grid content-start gap-4">
              {profile.vision && (
                <section className="site-card site-feature p-6" aria-labelledby="vision-h">
                  <h2 id="vision-h" className="site-eyebrow">
                    {t('visionTitle')}
                  </h2>
                  <p className="font-heading mt-2 text-xl leading-snug font-semibold text-balance">
                    {profile.vision}
                  </p>
                </section>
              )}
              {mission.length > 0 && (
                <section className="site-card p-6" aria-labelledby="mission-h">
                  <h2 id="mission-h" className="site-eyebrow">
                    {t('missionTitle')}
                  </h2>
                  <ol className="mt-3 grid gap-3">
                    {mission.map((m, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: daftar statis
                      <li key={i} className="flex gap-3">
                        <span
                          aria-hidden
                          className="font-heading grid size-7 shrink-0 place-items-center rounded-full bg-[var(--sa-soft-2)] text-sm font-bold text-[var(--sa-text)]"
                        >
                          {i + 1}
                        </span>
                        <span className="pt-0.5">{m}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          </div>
        )}
        {message.length > 0 && (
          <section
            className="site-card mt-12 grid gap-6 p-6 sm:p-8 md:grid-cols-[auto_1fr]"
            aria-labelledby="principal-h"
          >
            <div className="grid content-start justify-items-center gap-3 text-center md:justify-items-start md:text-left">
              <PrincipalPhoto
                url={profile.principalPhotoUrl}
                name={profile.principalName ?? t('principalRole')}
                size="size-40 md:size-56"
              />
              {profile.principalName && (
                <p className="font-heading font-semibold">
                  {profile.principalName}
                  <span className="text-muted-foreground block text-sm font-normal">
                    {t('principalRole')}
                  </span>
                </p>
              )}
            </div>
            <div>
              <h2 id="principal-h" className="font-heading mb-4 text-2xl font-bold tracking-tight">
                {t('principalTitle')}
              </h2>
              <div className="site-prose text-lg">
                {message.map((p, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: paragraf statis
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}

/* ---------- Agenda ---------- */

export async function AgendaPageView({
  name,
  links,
  items,
}: {
  name: string;
  links: SiteLinks;
  items: PublicItem[];
}) {
  const t = await getTranslations('site');
  const locale = (await getLocale()) as Locale;
  const groups = groupByMonth(items);
  const monthName = (m: string) =>
    new Intl.DateTimeFormat(locale === 'en' ? 'en' : 'id', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${m}-01T00:00:00Z`));
  return (
    <>
      <PageHead
        eyebrow={t('navAgenda')}
        title={t('agendaPageTitle')}
        subtitle={t('agendaPageSubtitle', { name })}
      />
      <div className={`${wrap} grid gap-10`}>
        {groups.map((g) => (
          <section key={g.month} aria-labelledby={`m-${g.month}`}>
            <h2
              id={`m-${g.month}`}
              className="font-heading mb-4 text-2xl font-bold tracking-tight capitalize"
            >
              {monthName(g.month)}
            </h2>
            <ol className="site-timeline grid max-w-3xl gap-3">
              {g.items.map((a, i) => (
                <AgendaRow key={a.id} item={a} href={`${links.news}/${a.id}`} delay={i * 60} />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}

/* ---------- Galeri ---------- */

export async function GalleryView({ data }: { data: SiteHome }) {
  const t = await getTranslations('site');
  return (
    <>
      <PageHead
        eyebrow={t('navGallery')}
        title={t('galleryTitle')}
        subtitle={t('gallerySubtitle', { name: data.school.name })}
      />
      <div className={wrap}>
        <SiteGallery
          photos={data.gallery ?? []}
          labels={{
            dialog: t('lbLabel'),
            close: t('lbClose'),
            prev: t('lbPrev'),
            next: t('lbNext'),
            counter: t('lbCounter', { current: '{current}', total: '{total}' }),
            open: t('lbOpen', { caption: '{caption}' }),
            openN: t('lbOpenN', { n: '{n}' }),
          }}
        />
      </div>
    </>
  );
}

/* ---------- SPMB ---------- */

export async function AdmissionView({ data, links }: { data: SiteHome; links: SiteLinks }) {
  const t = await getTranslations('site');
  return (
    <>
      <PageHead
        eyebrow={t('navAdmission')}
        title={t('admissionTitle')}
        subtitle={t('admissionSubtitle', { name: data.school.name })}
      />
      <div className={`${wrap} grid max-w-3xl gap-8`}>
        <section aria-labelledby="levels-h">
          <h2 id="levels-h" className="font-heading mb-3 text-2xl font-bold tracking-tight">
            {t('admissionLevelsTitle')}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {data.admission.openLevels.map((l) => (
              <li key={l} className="site-chip !px-4 !py-1.5 !text-base">
                {l}
              </li>
            ))}
          </ul>
        </section>
        <div className="flex flex-wrap gap-3">
          <a href={links.apply} className="site-btn">
            {t('apply')} <ArrowRight className="size-4" aria-hidden />
          </a>
          <a href={`${links.apply.replace(/\/$/, '')}/status`} className="site-btn-ghost">
            {t('checkStatus')}
          </a>
        </div>
      </div>
    </>
  );
}

/* ---------- Kontak ---------- */

export async function ContactView({ data }: { data: SiteHome }) {
  const t = await getTranslations('site');
  return (
    <>
      <PageHead eyebrow={t('navContact')} title={t('contactTitle')} subtitle={t('contactSubtitle')} />
      <div className={wrap}>
        <ContactBlock data={data} />
      </div>
    </>
  );
}
