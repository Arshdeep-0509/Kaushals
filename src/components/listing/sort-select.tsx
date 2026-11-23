'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SORT_OPTIONS, type SortKey } from '@/lib/listing/sort';
import { cn } from '@/lib/utils';

import { useListing } from './listing-provider';

/** "Sort by" + select with the six sort orders. Changing it resets to page 1. */
export function SortSelect({ className }: { className?: string }) {
  const { state, setSort } = useListing();

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <label
        id="listing-sort-label"
        htmlFor="listing-sort"
        className="text-[13px] whitespace-nowrap text-brown-soft"
      >
        Sort by
      </label>
      <Select value={state.sort} onValueChange={(value) => setSort(value as SortKey)}>
        <SelectTrigger
          id="listing-sort"
          aria-labelledby="listing-sort-label listing-sort"
          className="h-11 min-w-[220px] bg-white px-3 lg:text-sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {SORT_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value} className="lg:text-sm">
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
