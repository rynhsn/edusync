import { SectionPage, sectionMetadata } from '../pages';

export const generateMetadata = () => sectionMetadata('host', 'contact');

export default function Page() {
  return <SectionPage mode="host" section="contact" />;
}
