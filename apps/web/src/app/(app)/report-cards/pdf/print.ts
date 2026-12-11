import type { ReportLayout } from '@edusync/contracts';
import type { QueryClient } from '@tanstack/react-query';
import { api, schoolHeader, unwrap } from '@/lib/api';
import { fetchImageDataUrl } from '@/lib/cards/assets';
import { type IdentityLike, type KopSource, kopSourceOf } from '@/lib/kop';
import type { ReportDisplayOptions } from '@/lib/report-v2';
import { reportSettingsKey } from '../report-data';

export type { IdentityLike } from '@/lib/kop';

/** Semua yang dibutuhkan renderer PDF rapor selain dokumennya. */
export interface PrintSetup {
  display?: ReportDisplayOptions;
  layout?: ReportLayout;
  kop?: KopSource;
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
  return { ...kopSourceOf(i, fallbackAddress), logo: await logo } satisfies KopSource;
}

/** Kop sekolah (logo data URL) dari identitas sekolah di cache query; null bila gagal dimuat. */
export async function loadSchoolKop(qc: QueryClient, schoolId: string): Promise<KopSource | null> {
  try {
    const identity = await qc.fetchQuery({
      queryKey: ['school-identity', schoolId],
      queryFn: async () =>
        unwrap(await api.GET('/v1/school/identity', { params: { header: schoolHeader(schoolId) } })),
    });
    return await kopFromIdentity(identity, schoolId);
  } catch {
    return null;
  }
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
