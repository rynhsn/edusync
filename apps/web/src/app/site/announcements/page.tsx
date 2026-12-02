import { redirect } from 'next/navigation';

type Search = Record<string, string | string[] | undefined>;

/** Alamat lama /announcements dialihkan ke /berita (query kategori dan halaman ikut). */
export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === 'string') qs.set(k, v);
  redirect(`/site/berita${qs.size ? `?${qs}` : ''}`);
}
