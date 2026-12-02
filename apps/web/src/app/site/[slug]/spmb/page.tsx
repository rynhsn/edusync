import { SectionPage, sectionMetadata } from '../../pages';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return sectionMetadata('slug', 'admission', (await params).slug);
}

export default async function Page({ params }: Props) {
  return <SectionPage mode="slug" section="admission" slug={(await params).slug} />;
}
