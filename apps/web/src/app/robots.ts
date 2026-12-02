import type { MetadataRoute } from 'next';
import { requestOrigin } from '@/lib/site-origin';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = await requestOrigin();
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/v1/', '/api/', '/platform', '/enter', '/pay'] },
    sitemap: `${origin}/sitemap.xml`,
  };
}
