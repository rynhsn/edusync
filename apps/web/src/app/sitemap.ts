import type { MetadataRoute } from 'next';
import { MODULE_KEYS, MODULE_SLUG } from '@/lib/marketing-modules';
import { requestOrigin } from '@/lib/site-origin';

/** Halaman pemasaran di alamat utama. Halaman aplikasi (di balik login) sengaja tidak dimasukkan. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = await requestOrigin();
  const paths = [
    '/',
    '/fitur',
    ...MODULE_KEYS.map((k) => `/fitur/${MODULE_SLUG(k)}`),
    '/harga',
    '/tentang',
    '/kontak',
    '/bantuan',
    '/register',
  ];
  return paths.map((path) => ({ url: `${origin}${path}`, priority: path === '/' ? 1 : 0.7 }));
}
