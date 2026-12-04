'use server';

import { getCollection, SEARCH_MAX_LENGTH, searchProducts } from '@/lib/data';
import { parseListingParams, type ListingScope, type ListingState } from '@/lib/listing/url-state';
import type { FilterGroup } from '@/lib/listing/filters';
import type { CollectionPageOptions, PageInfo, ProductCardData } from '@/lib/types';

export type LoadMoreResponse = {
  products: ProductCardData[];
  pageInfo: PageInfo;
};

const EMPTY: LoadMoreResponse = { products: [], pageInfo: { hasNextPage: false, endCursor: null } };

/** Anything sent to a server action is untrusted: accept only a well-formed scope. */
function validScope(scope: unknown): ListingScope | null {
  if (typeof scope !== 'object' || scope === null) return null;
  const { collection, search } = scope as Record<string, unknown>;
  if (typeof collection === 'string' && collection.length <= 64) return { collection };
  if (typeof search === 'string' && search.trim() && search.length <= SEARCH_MAX_LENGTH) {
    return { search };
  }
  return null;
}

/** A collection page or the search results for a scope; null for an unknown collection. */
async function listingFor(
  scope: ListingScope,
  state: ListingState,
  options: CollectionPageOptions,
) {
  return 'search' in scope
    ? searchProducts(scope.search, state, options)
    : getCollection(scope.collection, state, options);
}

/**
 * "Load more" on listing pages: the next page after `cursor` for a collection (or search)
 * and listing state. The state arrives as its canonical query string (serializeListingState)
 * and is re-parsed here, because anything sent to a server action is untrusted input.
 */
export async function loadMoreProducts(
  scope: ListingScope,
  query: string,
  cursor: string,
): Promise<LoadMoreResponse> {
  const valid = validScope(scope);
  if (!valid || typeof query !== 'string' || typeof cursor !== 'string' || cursor.length > 64) {
    return EMPTY;
  }
  const state = parseListingParams(new URLSearchParams(query.slice(0, 2000)));
  const result = await listingFor(valid, { ...state, page: 1 }, { after: cursor });
  return result ? { products: result.products, pageInfo: result.pageInfo } : EMPTY;
}

export type CountResponse = {
  total: number;
  /** Faceted groups for the staged state, so the sheet's option counts stay honest. */
  filterGroups: FilterGroup[];
};

/**
 * Live count for the filter drawer / sheet while changes are staged: how many products the
 * staged state would show, plus its faceted groups. Same validation as loadMoreProducts.
 * Returns null for bad input or an unknown collection.
 */
export async function countProducts(
  scope: ListingScope,
  query: string,
): Promise<CountResponse | null> {
  const valid = validScope(scope);
  if (!valid || typeof query !== 'string') return null;
  const state = parseListingParams(new URLSearchParams(query.slice(0, 2000)));
  const result = await listingFor(valid, { ...state, page: 1 }, { first: 1 });
  return result ? { total: result.total, filterGroups: result.filterGroups } : null;
}
