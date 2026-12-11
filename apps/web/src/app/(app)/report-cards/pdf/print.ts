import type { ReportLayout } from '@edusync/contracts';
import type { QueryClient } from '@tanstack/react-query';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { fetchImageDataUrl } from '@/lib/cards/assets';
import type { ReportDisplayOptions } from '@/lib/report-v2';
import { reportSettingsKey } from '../report-data';
import type { KopSource } from './layout-pdf';

/** Identitas sekolah sebagaimana GET /v1/school/identity (staf) atau `print.identity` portal. */
export interface IdentityLike {
  name: string;
  officialName: string | null;
  logoUrl: string | null;
  street: string | null;
  village: string | null;
  district: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  phone: string | null;
  fax: string | null;
  email: string | null;
  website: string | null;
}

/** Semua yang dibutuhkan renderer PDF rapor selain dokumennya. */
export interface PrintSetup {
  display?: ReportDisplayOptions;
  layout?: ReportLayout;
  kop?: KopSource;
}

/** "Jl. X, Desa, Kec. Y, Kota, Provinsi 40000"; null bila kosong. */
function address(i: IdentityLike): string | null {
  const region = [i.city, [i.province, i.postalCode].filter(Boolean).join(' ')].filter(Boolean);
  const parts = [i.street, i.village, i.district ? `Kec. ${i.district}` : null, ...region].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

const logos = new Map<string, Promise<string | null>>();

/** Kop dari identitas sekolah; alamat cadangan = alamat pengaturan rapor. Logo diambil sekali per jalur. */
export async function kopFromIdentity(i: IdentityLike, schoolId: string, fallbackAddress?: string | null) {
  let logo: Promise<string | null> = Promise.resolve(null);
  if (i.logoUrl) {
    const url = i.logoUrl;
    if (!logos.has(url)) logos.set(url, fetchImageDataUrl(url, schoolId));
    logo = logos.get(url) as Promise<string | null>;
  }
  return {
    name: i.officialName || i.name,
    address: address(i) ?? fallbackAddress ?? null,
    phone: i.phone,
    fax: i.fax,
    email: i.email,
    website: i.website,
    logo: await logo,
  } satisfies KopSource;
}

/** Pengaturan rapor + identitas sekolah untuk staf; memakai cache query yang sama dengan layar lain. */
export async function loadPrintSetup(qc: QueryClient, schoolId: string) {
  const params = { header: schoolHeader(schoolId) };
  const [settings, identity] = await Promise.all([
    qc.fetchQuery({
      queryKey: reportSettingsKey(schoolId),
      queryFn: async () => unwrap(await api.GET('/v1/report-cards/settings', { params })),
    }),
    qc.fetchQuery({
      queryKey: ['school-identity', schoolId],
      queryFn: async () => unwrap(await api.GET('/v1/school/identity', { params })),
    }),
  ]);
  const kop = await kopFromIdentity(identity, schoolId, settings.address);
  return {
    settings,
    kop,
    print: {
      display: {
        showCocurricular: settings.showCocurricular,
        showGuardianResponse: settings.showGuardianResponse,
      },
      layout: settings.reportLayout,
      kop,
    } satisfies PrintSetup,
  };
}
