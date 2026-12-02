'use client';

import * as React from 'react';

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

type SortSelectProps = {
  /** "Sort by" on desktop, "Sort" in the tablet toolbar. */
  label?: string;
  className?: string;
  triggerClassName?: string;
};

/** Label + select with the six sort orders. Changing it resets to page 1. */
export function SortSelect({ label = 'Sort by', className, triggerClassName }: SortSelectProps) {
  const { state, setSort } = useListing();
  const id = React.useId();
  const labelId = `${id}-label`;

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <label id={labelId} htmlFor={id} className="text-[13px] whitespace-nowrap text-brown-soft">
        {label}
      </label>
      <Select value={state.sort} onValueChange={(value) => setSort(value as SortKey)}>
        <SelectTrigger
          id={id}
          aria-labelledby={`${labelId} ${id}`}
          className={cn('h-11 min-w-[220px] bg-white px-3 lg:text-sm', triggerClassName)}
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
