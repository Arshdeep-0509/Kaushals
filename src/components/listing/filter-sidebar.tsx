'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';

import type { FilterGroupId } from '@/lib/listing/facets';
import type { FilterGroup } from '@/lib/listing/filters';
import { activeFilterCount, selectedValues } from '@/lib/listing/state';
import { cn } from '@/lib/utils';

import { AvailabilitySwitch, FilterGroupView } from './filter-group-view';
import { useListing } from './listing-provider';

/** Groups that start collapsed (unless something in them is selected). */
const COLLAPSED_BY_DEFAULT: FilterGroupId[] = ['sleeve', 'fit', 'neck', 'workType'];

const legendClasses = 'text-xs font-medium tracking-[0.2em] uppercase';

type FilterSidebarProps = {
  groups: FilterGroup[];
  className?: string;
};

/**
 * Desktop filter column: sticky, scrolls on its own with a thin scrollbar. Every change
 * goes through the listing state (URL update, page reset).
 */
export function FilterSidebar({ groups, className }: FilterSidebarProps) {
  const listing = useListing();
  const { state } = listing;
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const hasFilters = activeFilterCount(state) > 0;

  const clearAll = () => {
    listing.clearAll();
    // The button disappears; keep focus in the sidebar.
    headingRef.current?.focus();
  };

  return (
    <aside
      aria-labelledby="filters-heading"
      className={cn(
        'sticky top-24 max-h-[calc(100vh-120px)] shrink-0 scrollbar-thin overflow-y-auto overscroll-contain pr-3',
        className,
      )}
    >
      <div className="flex min-h-11 items-center justify-between border-b border-gold-soft pb-4">
        <h2
          id="filters-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-[13px] font-medium tracking-[0.22em] uppercase outline-offset-4"
        >
          Filters
        </h2>
        {hasFilters ? (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex min-h-11 cursor-pointer items-center text-xs font-medium tracking-[0.16em] text-sale uppercase hover:text-ink"
          >
            Clear all
          </button>
        ) : null}
      </div>

      {groups.map((group) =>
        group.id === 'availability' ? (
          <AvailabilityRow key={group.id} group={group} />
        ) : (
          <FilterSection key={group.id} group={group} />
        ),
      )}
    </aside>
  );
}

function FilterSection({ group }: { group: FilterGroup }) {
  const listing = useListing();
  const { state } = listing;
  const selected = selectedValues(state, group.id);
  const [open, setOpen] = React.useState(
    () => !COLLAPSED_BY_DEFAULT.includes(group.id) || group.selectedCount > 0,
  );
  const panelId = React.useId();

  return (
    <fieldset className="border-b border-gold-soft py-5">
      <legend className="float-left w-full">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            legendClasses,
            '-my-3 flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 text-left',
          )}
        >
          <span>
            {group.label}
            {selected.length > 0 ? (
              <span className="ml-2 tracking-normal text-brown-soft normal-case">
                ({selected.length})
              </span>
            ) : null}
          </span>
          <ChevronDown
            className={cn(
              'size-4 shrink-0 transition-transform duration-(--duration-base) ease-luxe',
              open && 'rotate-180',
            )}
            strokeWidth={1.4}
            aria-hidden
          />
        </button>
      </legend>
      <div id={panelId} hidden={!open} className="clear-both pt-3">
        <FilterGroupView group={group} state={state} actions={listing} density="sidebar" />
      </div>
    </fieldset>
  );
}

function AvailabilityRow({ group }: { group: FilterGroup }) {
  const listing = useListing();
  return (
    <div className="py-5">
      <AvailabilitySwitch
        group={group}
        state={listing.state}
        actions={listing}
        density="sidebar"
        labelClassName={legendClasses}
      />
    </div>
  );
}
