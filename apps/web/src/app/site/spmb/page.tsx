import { SectionPage, sectionMetadata } from '../pages';

export const generateMetadata = () => sectionMetadata('host', 'admission');

export default function Page() {
  return <SectionPage mode="host" section="admission" />;
}
