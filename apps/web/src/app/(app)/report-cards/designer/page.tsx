import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { ReportDesignerView } from './designer-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('reportDesigner');
  return { title: t('title') };
}

export default function Page() {
  return (
    <Suspense>
      <ReportDesignerView />
    </Suspense>
  );
}
