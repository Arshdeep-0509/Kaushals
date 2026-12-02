'use client';

import * as React from 'react';
import { X } from 'lucide-react';

import type { FilterGroup } from '@/lib/listing/filters';
import { activeFilterChips, type ActiveFilterChip } from '@/lib/listing/state';
import { cn } from '@/lib/utils';

import { useListing } from './listing-provider';

/** Visible chip text. Sizes read "Size: M" so a lone letter is not ambiguous. */
export const chipText = (chip: ActiveFilterChip) =>
  chip.group === 'size' ? `Size: ${chip.label}` : chip.label;

type AppliedChipsProps = {
  groups: FilterGroup[];
  /** Receives focus when the last chip (or Clear all) is removed. */
  fallbackFocus: React.RefObject<HTMLElement | null>;
};

/**
 * One removable chip per applied filter, then "Clear all": a horizontal scroller of 32px
 * gold-soft chips on mobile, wrapping 36px white pills from md. Built from the optimistic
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
    <ul
      aria-label="Applied filters"
      className={cn(
        // Mobile: full-bleed scroller; py keeps the 44px hit areas inside its clip box.
        '-mx-5 scrollbar-none flex items-center gap-2 overflow-x-auto px-5 pt-0.5 pb-2.5',
        'md:mx-0 md:mb-6 md:flex-wrap md:overflow-visible md:px-0 md:pt-4 md:pb-0 lg:pt-0',
      )}
    >
      {chips.map((chip, index) => (
        <li key={`${chip.group}:${chip.value}`} className="shrink-0">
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
            className={cn(
              "relative flex cursor-pointer items-center whitespace-nowrap text-brown transition-colors duration-(--duration-fast) ease-luxe after:absolute after:inset-x-0 after:content-['']",
              'h-8 gap-1.5 bg-gold-soft px-2.5 text-xs after:-inset-y-1.5',
              'md:h-9 md:gap-2 md:rounded-pill md:border md:border-line md:bg-white md:px-3 md:text-[13px] md:after:-inset-y-1 md:hover:border-brown',
            )}
          >
            {chipText(chip)}
            <X className="size-3 md:size-3.5" strokeWidth={1.4} aria-hidden />
          </button>
        </li>
      ))}
      <li className="shrink-0">
        <button
          type="button"
          onClick={() => {
            listing.clearAll();
            fallbackFocus.current?.focus();
          }}
          className="inline-flex min-h-11 cursor-pointer items-center px-2 text-xs font-medium whitespace-nowrap text-sale hover:text-ink md:text-[13px]"
        >
          Clear all
        </button>
      </li>
    </ul>
  );
}
