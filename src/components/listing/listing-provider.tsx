'use client';

import * as React from 'react';

import { useListingState } from '@/hooks/use-listing-state';
import { LAST_LISTING_KEY } from '@/lib/last-listing';
import type { SortKey } from '@/lib/listing/sort';
import type { ListingState } from '@/lib/listing/state';

type ListingContextValue = ReturnType<typeof useListingState>;

const ListingContext = React.createContext<ListingContextValue | null>(null);

/**
 * One listing state for the whole page: sidebar, sort, chips and results share the same
 * optimistic state and the same pending transition (so the results can show progress for
 * a change made in the sidebar). Must render inside <Suspense> (useSearchParams).
 */
export function ListingProvider({
  state,
  defaultSort,
  children,
}: {
  state: ListingState;
  /** The collection's default sort (never written to the URL). */
  defaultSort?: SortKey;
  children: React.ReactNode;
}) {
  const value = useListingState(state, defaultSort);

  // Remember this listing (with its filters and ?page) for the product page's back button.
  const href = value.hrefFor(value.state);
  React.useEffect(() => {
    try {
      window.sessionStorage.setItem(LAST_LISTING_KEY, href);
    } catch {
      // Storage unavailable: back falls back to /shop.
    }
  }, [href]);
  return <ListingContext value={value}>{children}</ListingContext>;
}

export function useListing(): ListingContextValue {
  const value = React.use(ListingContext);
  if (!value) throw new Error('useListing must be used inside <ListingProvider>');
  return value;
}
