'use client';

import * as React from 'react';

import { useListingState } from '@/hooks/use-listing-state';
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
  children,
}: {
  state: ListingState;
  children: React.ReactNode;
}) {
  const value = useListingState(state);
  return <ListingContext value={value}>{children}</ListingContext>;
}

export function useListing(): ListingContextValue {
  const value = React.use(ListingContext);
  if (!value) throw new Error('useListing must be used inside <ListingProvider>');
  return value;
}
