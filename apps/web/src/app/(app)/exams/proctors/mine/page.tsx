import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { MineView } from './mine-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('examProctors');
  return { title: t('myTitle') };
}

export default function Page() {
  return <MineView />;
}
