import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CouponsView } from './coupons-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('platformCoupons');
  return { title: t('title') };
}

export default function CouponsPage() {
  return <CouponsView />;
}
