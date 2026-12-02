import { SectionPage, sectionMetadata } from '../pages';

export const generateMetadata = () => sectionMetadata('host', 'agenda');

export default function Page() {
  return <SectionPage mode="host" section="agenda" />;
}
