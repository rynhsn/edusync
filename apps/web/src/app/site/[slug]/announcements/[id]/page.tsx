import { redirect } from 'next/navigation';

type Props = { params: Promise<{ slug: string; id: string }> };

export default async function Page({ params }: Props) {
  const { slug, id } = await params;
  redirect(`/site/${encodeURIComponent(slug)}/berita/${encodeURIComponent(id)}`);
}
