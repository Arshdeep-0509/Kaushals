import type { MetadataRoute } from 'next';

import { INFO_PAGES, ROUTES } from '@/lib/constants';
import { getCollections, getProductHandles } from '@/lib/data';
import { env } from '@/lib/env';

/** Home, shop, every collection and product (from the data layer), and the content pages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  const url = (path: string) => `${base}${path}`;
  const [collections, productHandles] = await Promise.all([getCollections(), getProductHandles()]);

  return [
    { url: url(ROUTES.home), changeFrequency: 'daily', priority: 1 },
    { url: url(ROUTES.shop), changeFrequency: 'daily', priority: 0.9 },
    ...collections
      .filter((c) => c.handle !== 'all')
      .map((c) => ({
        url: url(ROUTES.collection(c.handle)),
        changeFrequency: 'daily' as const,
        priority: 0.8,
      })),
    ...productHandles.map((handle) => ({
      url: url(ROUTES.product(handle)),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    { url: url(ROUTES.contact), changeFrequency: 'yearly', priority: 0.3 },
    ...INFO_PAGES.map((page) => ({
      url: url(ROUTES.page(page.handle)),
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    })),
  ];
}
