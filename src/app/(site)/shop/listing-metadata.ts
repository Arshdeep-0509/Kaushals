import type { Metadata } from 'next';

import { ROUTES } from '@/lib/constants';
import { getCollection } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';

/**
 * Metadata for /shop and /shop/[collection]. It depends on the route only (not the query),
 * so it is part of the prerendered <head>. The canonical is the bare collection URL (no
 * filters, sort or page); pages with two or more filter groups get an X-Robots-Tag noindex
 * header from src/proxy.ts (lib/listing/robots.ts).
 */
export async function listingMetadata(handle: string): Promise<Metadata> {
  const result = await getCollection(handle);
  if (!result) return {};

  const { collection } = result;
  const noun = handle === 'all' ? 'clothing' : collection.title.toLowerCase();

  return buildMetadata({
    title: `${collection.title} — Indo-western ${noun} for women`,
    description: collection.seo?.description || collection.description,
    path: handle === 'all' ? ROUTES.shop : ROUTES.collection(handle),
  });
}
