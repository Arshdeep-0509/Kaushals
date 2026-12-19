import { FACETS } from './facets';

/*
 * Listings with two or more filter groups applied (e.g. ivory + size M) stay out of search
 * results: crawlers index collections and single-facet pages only. Decided from the URL in
 * src/proxy.ts and sent as an X-Robots-Tag header, so the listing's own metadata depends on
 * the route alone and is part of the prerendered <head>.
 */

const FILTER_PARAMS = new Set(FACETS.map((facet) => facet.param));

/** Distinct filter groups in a listing URL's query (sort, page and sub-chips do not count). */
export function filterGroupCount(params: URLSearchParams): number {
  let count = 0;
  for (const param of FILTER_PARAMS) {
    if (params.getAll(param).some((value) => value.trim() !== '')) count += 1;
  }
  return count;
}

export const noindexListing = (params: URLSearchParams) => filterGroupCount(params) >= 2;

export const LISTING_NOINDEX_HEADER = 'noindex, follow';
