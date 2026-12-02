import { SectionPage, sectionMetadata } from '../pages';

export const generateMetadata = () => sectionMetadata('host', 'profile');

export default function Page() {
  return <SectionPage mode="host" section="profile" />;
}
