'use server';

import { ROUTES, SEARCH_MIN_CHARS } from '@/lib/constants';
import { getCollection, predictiveSearch, SEARCH_MAX_LENGTH, searchProducts } from '@/lib/data';
import type { ProductCardData } from '@/lib/types';

export type PredictiveResponse = {
  query: string;
  /** Query completions, max 4. */
  suggestions: string[];
  /** Max 3, already resolved to links (the overlay needs nothing else). */
  collections: { title: string; href: string }[];
  /** Max 6, best first. */
  products: ProductCardData[];
  /** All matches, for "See all N results" (predictiveSearch has no count). */
  total: number;
  /** Bestsellers for the no-results state; empty when there are results. */
  popular: ProductCardData[];
};

const empty = (query: string): PredictiveResponse => ({
  query,
  suggestions: [],
  collections: [],
  products: [],
  total: 0,
  popular: [],
});

/**
 * As-you-type results for the search overlay. Server action so the data layer stays on the
 * server. Shopify: one request with predictiveSearch plus search(first: 0) { totalCount }.
 */
export async function predictiveSearchAction(rawQuery: string): Promise<PredictiveResponse> {
  if (typeof rawQuery !== 'string') return empty('');
  const query = rawQuery.trim().slice(0, SEARCH_MAX_LENGTH);
  if (query.length < SEARCH_MIN_CHARS) return empty(query);

  const [predictive, counted] = await Promise.all([
    predictiveSearch(query),
    searchProducts(query, undefined, { first: 1 }),
  ]);
  const popular =
    counted.matchCount === 0
      ? ((await getCollection('bestsellers', undefined, { first: 4 }))?.products ?? [])
      : [];

  return {
    query,
    suggestions: predictive.suggestions,
    collections: predictive.collections.map((c) => ({
      title: c.title,
      href: c.handle === 'all' ? ROUTES.shop : ROUTES.collection(c.handle),
    })),
    products: predictive.products,
    total: counted.matchCount,
    popular,
  };
}
