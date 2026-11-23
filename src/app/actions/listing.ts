'use server';

import { getCollection } from '@/lib/data';
import { parseListingParams } from '@/lib/listing/url-state';
import type { PageInfo, ProductCardData } from '@/lib/types';

export type LoadMoreResponse = {
  products: ProductCardData[];
  pageInfo: PageInfo;
};

const EMPTY: LoadMoreResponse = { products: [], pageInfo: { hasNextPage: false, endCursor: null } };

/**
 * "Load more" on listing pages: the next page after `cursor` for a collection and listing
 * state. The state arrives as its canonical query string (serializeListingState) and is
 * re-parsed here, because anything sent to a server action is untrusted input.
 */
export async function loadMoreProducts(
  handle: string,
  query: string,
  cursor: string,
): Promise<LoadMoreResponse> {
  if (
    typeof handle !== 'string' ||
    typeof query !== 'string' ||
    typeof cursor !== 'string' ||
    handle.length > 64 ||
    cursor.length > 64
  ) {
    return EMPTY;
  }
  const state = parseListingParams(new URLSearchParams(query.slice(0, 2000)));
  const result = await getCollection(handle, { ...state, page: 1 }, { after: cursor });
  return result ? { products: result.products, pageInfo: result.pageInfo } : EMPTY;
}
