import type { ListingItem } from './filters';

/*
 * Sort orders for listing pages. Client-safe: the sort menu imports SORT_OPTIONS.
 *
 * Shopify mapping (ProductCollectionSortKeys / ProductSortKeys for search):
 *   recommended -> COLLECTION_DEFAULT (RELEVANCE on search)
 *   new         -> CREATED, reverse: true
 *   price-asc   -> PRICE
 *   price-desc  -> PRICE, reverse: true
 *   discount    -> no native key: sort by a `custom.discount_percent` metafield in a
 *                  merchandising app, or fetch the filtered set and sort server-side
 *   bestselling -> BEST_SELLING
 */

export const SORT_OPTIONS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'new', label: 'What’s New' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'discount', label: 'Better Discount' },
  { value: 'bestselling', label: 'Bestselling' },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]['value'];

export const SORT_KEYS = SORT_OPTIONS.map((o) => o.value) as [SortKey, ...SortKey[]];

export const DEFAULT_SORT: SortKey = 'recommended';

export function sortLabel(key: SortKey): string {
  return SORT_OPTIONS.find((o) => o.value === key)?.label ?? key;
}

type Compare = (a: ListingItem, b: ListingItem) => number;

const byRank: Compare = (a, b) => a.salesRank - b.salesRank;
const byNewest: Compare = (a, b) => b.product.createdAt.localeCompare(a.product.createdAt);
const byPrice: Compare = (a, b) => a.card.price.amount - b.card.price.amount;
const byDiscount: Compare = (a, b) => (b.card.discountPercent ?? 0) - (a.card.discountPercent ?? 0);
const byHandle: Compare = (a, b) => a.product.handle.localeCompare(b.product.handle);

/** Chains comparators; the handle is the final tie-break so every order is total and stable. */
const chain =
  (...compares: Compare[]): Compare =>
  (a, b) => {
    for (const compare of [...compares, byHandle]) {
      const result = compare(a, b);
      if (result !== 0) return result;
    }
    return 0;
  };

const COMPARATORS: Record<SortKey, Compare> = {
  recommended: chain(byRank, byNewest),
  new: chain(byNewest, byRank),
  'price-asc': chain(byPrice, byRank),
  'price-desc': chain((a, b) => byPrice(b, a), byRank),
  discount: chain(byDiscount, byRank),
  bestselling: chain(byRank),
};

/** Returns a new, sorted array. */
export function sortItems<T extends ListingItem>(items: readonly T[], sort: SortKey): T[] {
  return [...items].sort(COMPARATORS[sort]);
}
