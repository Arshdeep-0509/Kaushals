import type { Metadata } from 'next';

import { ROUTES } from '@/lib/constants';
import { getCollection, getCollections } from '@/lib/data';
import { parseListingParams, type RawParams } from '@/lib/listing/url-state';

/**
 * Metadata for /shop and /shop/[collection]. The canonical is the bare collection URL (no
 * filters, sort or page). Pages with more than one filter group applied are noindex, so
 * crawlers index collections and single-facet pages (e.g. ivory kurtis) only.
 */
export async function listingMetadata(
  handle: string,
  searchParams: Promise<RawParams>,
): Promise<Metadata> {
  const meta = (await getCollections()).find((c) => c.handle === handle);
  const state = parseListingParams(await searchParams, {
    defaultSort: meta?.listing.defaultSort,
  });
  const result = await getCollection(handle, state);
  if (!result) return {};

  const { collection, appliedChips } = result;
  const noun = handle === 'all' ? 'clothing' : collection.title.toLowerCase();
  const activeGroups = new Set(appliedChips.map((chip) => chip.group)).size;

  return {
    title: `${collection.title} — Indo-western ${noun} for women`,
    description: collection.description,
    alternates: { canonical: handle === 'all' ? ROUTES.shop : ROUTES.collection(handle) },
    ...(activeGroups > 1 && { robots: { index: false, follow: true } }),
  };
}
