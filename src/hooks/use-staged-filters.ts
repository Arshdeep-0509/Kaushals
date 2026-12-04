'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { countProducts, type CountResponse } from '@/app/actions/listing';
import type { FilterGroup } from '@/lib/listing/filters';
import {
  activeFilterCount,
  clearAll,
  serializeListingState,
  setRange,
  type ListingScope,
  toggleValue,
  type ListingState,
} from '@/lib/listing/state';

/** Wait for a short pause in tapping before asking the server for a count. */
const COUNT_DELAY_MS = 150;

type StagedFiltersOptions = {
  /** The collection or search query the counts are for. */
  scope: ListingScope;
  /** Applied (URL) state, total and groups from the server. */
  applied: ListingState;
  total: number;
  groups: FilterGroup[];
  /** Staging starts from the applied state each time the sheet opens. */
  open: boolean;
};

const queryOf = (state: ListingState) => serializeListingState({ ...state, page: 1 });

/**
 * Filter changes made in the tablet drawer or mobile sheet. They stay local until the
 * caller applies them; meanwhile countProducts() returns the live total (and faceted
 * groups) for the staged state, so "Show N items" is always right.
 */
export function useStagedFilters({ scope, applied, total, groups, open }: StagedFiltersOptions) {
  const [staged, setStaged] = useState(applied);
  const [live, setLive] = useState<(CountResponse & { query: string }) | null>(null);

  // Opening restores the current URL state; anything staged before is discarded.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setStaged(applied);
      setLive(null);
    }
  }

  const stagedQuery = queryOf(staged);
  const appliedQuery = queryOf(applied);
  const dirty = stagedQuery !== appliedQuery;
  // Compare scopes by value: a server re-render hands over a new (equal) object.
  const scopeKey = JSON.stringify(scope);

  useEffect(() => {
    if (!open || !dirty) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void countProducts(JSON.parse(scopeKey) as ListingScope, stagedQuery).then((result) => {
        if (!cancelled && result) setLive({ ...result, query: stagedQuery });
      });
    }, COUNT_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, dirty, scopeKey, stagedQuery]);

  const toggle = useCallback(
    (group: FilterGroup['id'], value: string) => setStaged((s) => toggleValue(s, group, value)),
    [],
  );
  const setStagedRange = useCallback(
    (range: Parameters<typeof setRange>[1]) => setStaged((s) => setRange(s, range)),
    [],
  );
  const clear = useCallback(() => setStaged((s) => clearAll(s)), []);

  return useMemo(() => {
    const fresh = !dirty
      ? { total, filterGroups: groups }
      : live?.query === stagedQuery
        ? live
        : null;
    return {
      staged,
      /** True when the staged state differs from the URL. */
      dirty,
      /** Groups for the staged state (the last known ones while a count is in flight). */
      groups: fresh?.filterGroups ?? live?.filterGroups ?? groups,
      /** Products the staged state shows; the previous figure while counting. */
      total: fresh?.total ?? live?.total ?? total,
      counting: fresh === null,
      selectedCount: activeFilterCount(staged),
      actions: { toggle, setRange: setStagedRange },
      clearAll: clear,
    };
  }, [staged, stagedQuery, dirty, live, groups, total, toggle, setStagedRange, clear]);
}
