import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RosterView } from './roster-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('examProctors');
  return { title: t('rosterTitle') };
}

export default async function Page({ params }: PageProps<'/exams/proctors/[id]'>) {
  const { id } = await params;
  return <RosterView id={id} />;
}
