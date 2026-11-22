'use client';

import { useCallback, useMemo, useOptimistic, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import type { FilterGroupId, PriceRange } from '@/lib/listing/facets';
import type { SortKey } from '@/lib/listing/sort';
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
 * write a canonical URL with router.replace (no history entry, no scroll jump) inside a
 * transition; the returned `state` is optimistic, so controls react instantly while the
 * server renders the new results. Filter and sort changes reset to page 1.
 *
 * Query keys the listing does not own (e.g. `q` on /search) are preserved.
 * Render the calling component inside <Suspense>: useSearchParams needs a boundary.
 */
export function useListingState(serverState: ListingState) {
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
      const query = [kept.toString(), serializeListingState(next)].filter(Boolean).join('&');
      return query ? `${pathname}?${query}` : pathname;
    },
    [pathname, searchParams],
  );

  const update = useCallback(
    (change: (current: ListingState) => ListingState) => {
      const next = change(state);
      startTransition(() => {
        setOptimisticState(next);
        router.replace(hrefFor(next), { scroll: false });
      });
    },
    [state, hrefFor, router, setOptimisticState],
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
      setPage: (page: number) => update((s) => setPage(s, page)),
      setSub: (sub: string | null) => update((s) => setSub(s, sub)),
      clearGroup: (group: FilterGroupId) => update((s) => clearGroup(s, group)),
      clearAll: () => update(clearAll),
    }),
    [state, isPending, hrefFor, update],
  );
}
