'use server';

import { SEARCH_MIN_CHARS } from '@/lib/constants';
import { getCollection, searchProducts } from '@/lib/data';
import type { ProductCardData } from '@/lib/types';

export type SearchResponse = {
  query: string;
  /** First `limit` matches. */
  products: ProductCardData[];
  /** Total matches, for "See all N results". */
  total: number;
  /** Bestsellers shown in the no-results state. Empty when there are results. */
  popular: ProductCardData[];
};

/** Live search for the search overlay. Server action so the data layer stays server-only. */
export async function searchAction(rawQuery: string, limit = 8): Promise<SearchResponse> {
  const query = rawQuery.trim().slice(0, 100);
  if (query.length < SEARCH_MIN_CHARS) return { query, products: [], total: 0, popular: [] };

  const results = await searchProducts(query);
  const popular =
    results.length === 0
      ? ((await getCollection('bestsellers', undefined, { first: 4 }))?.products ?? [])
      : [];

  return { query, products: results.slice(0, limit), total: results.length, popular };
}
