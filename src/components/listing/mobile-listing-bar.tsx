'use client';

import * as React from 'react';
import { ArrowUpDown, SlidersHorizontal } from 'lucide-react';

import { activeFilterCount } from '@/lib/listing/state';

import { FilterSheet } from './filter-sheet';
import { FilterCountBadge } from './listing-toolbar';
import { useListing } from './listing-provider';
import { SortSheet } from './sort-sheet';
import { useFilterSheet, type FilterSheetSource } from './use-filter-sheet';
import { useBottomUi } from '@/lib/bottom-ui';

const half =
  'flex h-14 cursor-pointer items-center justify-center gap-2.5 text-[13px] font-medium tracking-[0.18em] text-brown uppercase transition-colors duration-(--duration-fast) ease-luxe active:bg-sand';

/**
 * Mobile only: the fixed "Sort | Filter" bar at the bottom of listing pages (the site tab
 * bar is hidden here), plus the sort and filter sheets it opens. The body's bottom padding
 * for the tab bar (65px + safe area) already clears this 57px bar.
 */
export function MobileListingBar({ source }: { source: FilterSheetSource }) {
  const listing = useListing();
  const filterRef = React.useRef<HTMLButtonElement>(null);
  const sortRef = React.useRef<HTMLButtonElement>(null);
  const filters = useFilterSheet(source, filterRef);
  const [sortOpen, setSortOpen] = React.useState(false);
  const count = activeFilterCount(listing.state);
  const bottomUi = useBottomUi();

  return (
    <>
      <div
        ref={bottomUi}
        className="fixed inset-x-0 bottom-0 z-(--z-tabbar) grid grid-cols-2 border-t border-gold-soft bg-white pb-[env(safe-area-inset-bottom)] shadow-bar md:hidden"
      >
        <button
          type="button"
          ref={sortRef}
          aria-haspopup="dialog"
          onClick={() => setSortOpen(true)}
          className={`${half} border-r border-gold-soft`}
        >
          <ArrowUpDown className="size-[18px]" strokeWidth={1.4} aria-hidden />
          Sort
        </button>
        <button
          ref={filterRef}
          type="button"
          aria-haspopup="dialog"
          onClick={filters.show}
          className={half}
        >
          <SlidersHorizontal className="size-[18px]" strokeWidth={1.4} aria-hidden />
          Filter
          <FilterCountBadge count={count} />
        </button>
      </div>

      <SortSheet open={sortOpen} onOpenChange={setSortOpen} returnFocusRef={sortRef} />
      <FilterSheet sheet={filters} />
    </>
  );
}
