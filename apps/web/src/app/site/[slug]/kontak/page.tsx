import { SectionPage, sectionMetadata } from '../../pages';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return sectionMetadata('slug', 'contact', (await params).slug);
}

export default async function Page({ params }: Props) {
  return <SectionPage mode="slug" section="contact" slug={(await params).slug} />;
}
