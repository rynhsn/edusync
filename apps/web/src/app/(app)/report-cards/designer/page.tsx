import { redirect } from 'next/navigation';

/** Designer kini menjadi tab Rapor dan Rapor sementara di Pengaturan rapor; tautan lama diarahkan ke sana. */
export default async function Page({ searchParams }: { searchParams: Promise<{ doc?: string }> }) {
  const { doc } = await searchParams;
  redirect(`/report-cards/settings?tab=${doc === 'interim' ? 'interim' : 'report'}`);
}
