'use client';

import { useCallback, useMemo, useOptimistic, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import type { FilterGroupId, PriceRange } from '@/lib/listing/facets';
import { DEFAULT_SORT, type SortKey } from '@/lib/listing/sort';
import { track } from '@/lib/analytics';
import {
  LISTING_PARAMS,
  clearAll,
  clearGroup,
  serializeListingState,
  setPage,
  setRange,
  setSort,
  setSub,
  toggleValue,
  type ListingState,
} from '@/lib/listing/state';

/**
 * Listing state for filter, sort and pagination controls.
 *
 * Pass the state the server parsed (`result.state` from getCollection): zod parsing stays
 * on the server, and the server's view already drops filters that do not apply. Updates
 * write a canonical URL inside a transition, without scrolling; the returned `state` is
 * optimistic, so controls react instantly while the server renders the new results.
 * Filter and sort changes reset to page 1 and push a history entry, so back/forward replay
 * filter states; page changes ("load more") replace the current entry.
 *
 * Query keys the listing does not own (e.g. `q` on /search) are preserved. `defaultSort` is
 * the collection's own default (New Arrivals: "new"), left out of URLs like any default.
 * Render the calling component inside <Suspense>: useSearchParams needs a boundary.
 */
/** Filters present in `next` but not in `prev` (for filter_applied; removals are not sent). */
function addedFilters(prev: ListingState, next: ListingState): { group: string; value: string }[] {
  const added: { group: string; value: string }[] = [];
  for (const [group, values] of Object.entries(next.filters)) {
    const before = new Set(prev.filters[group as keyof ListingState['filters']] ?? []);
    for (const value of values) if (!before.has(value)) added.push({ group, value });
  }
  const range = (r: ListingState['price']) => (r ? `${r.min ?? ''}-${r.max ?? ''}` : null);
  if (next.price && range(next.price) !== range(prev.price)) {
    added.push({ group: 'price', value: range(next.price)! });
  }
  if (next.discount !== null && next.discount !== prev.discount) {
    added.push({ group: 'discount', value: String(next.discount) });
  }
  if (next.inStock && !prev.inStock) added.push({ group: 'instock', value: '1' });
  return added;
}

export function useListingState(serverState: ListingState, defaultSort: SortKey = DEFAULT_SORT) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [state, setOptimisticState] = useOptimistic(serverState);

  const hrefFor = useCallback(
    (next: ListingState) => {
      const kept = new URLSearchParams();
      for (const [key, value] of searchParams.entries()) {
        if (!LISTING_PARAMS.includes(key)) kept.append(key, value);
      }
      const query = [kept.toString(), serializeListingState(next, defaultSort)]
        .filter(Boolean)
        .join('&');
      return query ? `${pathname}?${query}` : pathname;
    },
    [pathname, searchParams, defaultSort],
  );

  const update = useCallback(
    (change: (current: ListingState) => ListingState, history: 'push' | 'replace' = 'push') => {
      const next = change(state);
      for (const { group, value } of addedFilters(state, next)) {
        track('filter_applied', { group, value, item_list_id: pathname });
      }
      startTransition(() => {
        setOptimisticState(next);
        router[history](hrefFor(next), { scroll: false });
      });
    },
    [state, hrefFor, router, setOptimisticState, pathname],
  );

  return useMemo(
    () => ({
      state,
      isPending,
      /** URL for a state, e.g. for a <Link> "load more" fallback. */
      hrefFor,
      update,
      toggle: (group: FilterGroupId, value: string) => update((s) => toggleValue(s, group, value)),
      setRange: (range: PriceRange | null) => update((s) => setRange(s, range)),
      setSort: (sort: SortKey) => update((s) => setSort(s, sort)),
      setPage: (page: number) => update((s) => setPage(s, page), 'replace'),
      setSub: (sub: string | null) => update((s) => setSub(s, sub)),
      clearGroup: (group: FilterGroupId) => update((s) => clearGroup(s, group)),
      clearAll: () => update(clearAll),
    }),
    [state, isPending, hrefFor, update],
  );
}
