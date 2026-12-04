'use client';

import { useCallback, useState, type RefObject } from 'react';

import { useSheetHistory } from '@/hooks/use-sheet-history';
import { useStagedFilters } from '@/hooks/use-staged-filters';
import type { FilterGroupId } from '@/lib/listing/facets';
import type { FilterGroup } from '@/lib/listing/filters';
import type { ListingScope } from '@/lib/listing/state';

import { useListing } from './listing-provider';

export type FilterSheetSource = {
  scope: ListingScope;
  /** Server total and groups for the applied (URL) state. */
  total: number;
  groups: FilterGroup[];
  /** Group open (drawer) or selected (sheet) first: Colour, or e.g. Discount on Sale. */
  initialGroup?: FilterGroupId;
};

/**
 * Open state + staged filters for the tablet drawer and the mobile sheet. Changes stay
 * local until `apply()`, which writes them to the URL in one history entry. Closing any
 * other way (X, Esc, overlay, back button) discards them.
 */
export function useFilterSheet(
  { scope, total, groups, initialGroup = 'colour' }: FilterSheetSource,
  /** The button that opens the sheet; focus returns to it on close. */
  triggerRef: RefObject<HTMLButtonElement | null>,
) {
  const listing = useListing();
  const [open, setOpen] = useState(false);
  const release = useSheetHistory(open, () => setOpen(false));
  const staged = useStagedFilters({ scope, applied: listing.state, total, groups, open });

  const close = useCallback(() => {
    release('back');
    setOpen(false);
  }, [release]);

  const apply = () => {
    if (staged.dirty) {
      const next = { ...staged.staged, page: 1 };
      release('reuse');
      listing.update(() => next, 'replace');
    } else {
      release('back');
    }
    setOpen(false);
  };

  return {
    open,
    initialGroup,
    /** For SheetContent: send focus back to the opener, even after the URL changed. */
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      triggerRef.current?.focus();
    },
    show: () => setOpen(true),
    onOpenChange: (next: boolean) => (next ? setOpen(true) : close()),
    staged,
    apply,
  };
}

export type FilterSheetController = ReturnType<typeof useFilterSheet>;
