import { redirect } from 'next/navigation';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Alamat lama /site/<slug>/announcements dialihkan ke /berita (query ikut). */
export default async function Page({ params, searchParams }: Props) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === 'string') qs.set(k, v);
  redirect(`/site/${encodeURIComponent((await params).slug)}/berita${qs.size ? `?${qs}` : ''}`);
}
