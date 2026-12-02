import { SectionPage, sectionMetadata } from '../pages';

export const generateMetadata = () => sectionMetadata('host', 'gallery');

export default function Page() {
  return <SectionPage mode="host" section="gallery" />;
}
