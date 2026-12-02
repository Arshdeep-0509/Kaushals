'use client';

import * as React from 'react';
import { ListFilter } from 'lucide-react';

import { activeFilterCount } from '@/lib/listing/state';
import { cn } from '@/lib/utils';

import { FilterDrawer } from './filter-drawer';
import { useListing } from './listing-provider';
import { SortSelect } from './sort-select';
import { SubCategoryChips, type SubCategoryChip } from './sub-category-chips';
import { useFilterSheet, type FilterSheetSource } from './use-filter-sheet';

/** Gold count badge on the Filters / Filter buttons. */
export function FilterCountBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] leading-none font-medium tracking-normal text-ink">
      {count}
      <span className="sr-only"> applied</span>
    </span>
  );
}

/**
 * Below lg. Tablet: a sticky bar under the header with Filters (opens the drawer), the
 * sub-category chips and Sort; it slides up with the header when that hides on scroll.
 * Mobile: just the sub-category chips (Sort and Filter live in the bottom bar).
 */
export function ListingToolbar({
  chips,
  source,
}: {
  chips: SubCategoryChip[];
  source: FilterSheetSource;
}) {
  const listing = useListing();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const sheet = useFilterSheet(source, triggerRef);
  const count = activeFilterCount(listing.state);

  return (
    <div
      className={cn(
        'lg:hidden',
        'max-md:-mx-5 max-md:px-5 max-md:pt-3 max-md:pb-1',
        // Tablet: full-bleed ivory bar, stuck under the 84px header and following it.
        'md:sticky md:top-21 md:z-(--z-toolbar) md:-mx-8 md:bg-ivory md:px-8',
        'md:transition-[translate] md:duration-(--duration-base) md:ease-luxe',
        '[:root:has(header[data-hidden])_&]:md:-translate-y-21',
      )}
    >
      <div className="flex items-center gap-3 md:border-y md:border-gold-soft md:py-3">
        <button
          type="button"
          ref={triggerRef}
          onClick={sheet.show}
          aria-haspopup="dialog"
          className="hidden h-[46px] shrink-0 cursor-pointer items-center gap-2.5 border border-brown bg-white px-5 text-[13px] font-medium tracking-[0.18em] text-brown uppercase transition-colors duration-(--duration-fast) ease-luxe hover:bg-sand md:inline-flex"
        >
          <ListFilter className="size-[18px]" strokeWidth={1.4} aria-hidden />
          Filters
          <FilterCountBadge count={count} />
        </button>

        <SubCategoryChips chips={chips} className="flex-1" />

        <SortSelect
          label="Sort"
          className="hidden shrink-0 md:flex"
          triggerClassName="h-[46px] min-w-[180px]"
        />
      </div>

      <FilterDrawer sheet={sheet} />
    </div>
  );
}
