'use client';

import * as React from 'react';
import { X } from 'lucide-react';

import type { FilterGroup } from '@/lib/listing/filters';
import { activeFilterChips, type ActiveFilterChip } from '@/lib/listing/state';

import { useListing } from './listing-provider';

/** Visible chip text. Sizes read "Size: M" so a lone letter is not ambiguous. */
const chipText = (chip: ActiveFilterChip) =>
  chip.group === 'size' ? `Size: ${chip.label}` : chip.label;

type AppliedChipsProps = {
  groups: FilterGroup[];
  /** Receives focus when the last chip (or Clear all) is removed. */
  fallbackFocus: React.RefObject<HTMLElement | null>;
};

/**
 * One removable pill per applied filter, then "Clear all". Built from the optimistic
 * state so a chip disappears the moment it is removed. Focus moves to the neighbouring
 * chip, so keyboard users never land on <body>.
 */
export function AppliedChips({ groups, fallbackFocus }: AppliedChipsProps) {
  const listing = useListing();
  const chips = activeFilterChips(listing.state, groups);
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const focusIndex = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (focusIndex.current === null) return;
    const target = refs.current[Math.min(focusIndex.current, chips.length - 1)];
    focusIndex.current = null;
    (target ?? fallbackFocus.current)?.focus();
  });

  if (chips.length === 0) return null;

  return (
    <ul aria-label="Applied filters" className="mb-6 flex flex-wrap items-center gap-2">
      {chips.map((chip, index) => (
        <li key={`${chip.group}:${chip.value}`}>
          <button
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            aria-label={`Remove filter ${chipText(chip)}`}
            onClick={() => {
              focusIndex.current = index;
              listing.toggle(chip.group, chip.value);
            }}
            className="relative flex h-9 cursor-pointer items-center gap-2 rounded-pill border border-line bg-white px-3 text-[13px] text-brown transition-colors duration-(--duration-fast) ease-luxe after:absolute after:inset-x-0 after:-inset-y-1 after:content-[''] hover:border-brown"
          >
            {chipText(chip)}
            <X className="size-3.5" strokeWidth={1.4} aria-hidden />
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={() => {
            listing.clearAll();
            fallbackFocus.current?.focus();
          }}
          className="inline-flex min-h-11 cursor-pointer items-center px-2 text-[13px] font-medium text-sale hover:text-ink"
        >
          Clear all
        </button>
      </li>
    </ul>
  );
}
