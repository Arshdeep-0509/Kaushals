'use client';

import Link from 'next/link';

import { cn } from '@/lib/utils';

import { useListing } from './listing-provider';

/** One chip: a sub-collection of this page (toggles ?sub=) or a link to a sibling collection. */
export type SubCategoryChip =
  | { kind: 'sub'; handle: string | null; label: string }
  | { kind: 'link'; href: string; label: string };

const chipClasses =
  "relative inline-flex h-[38px] shrink-0 cursor-pointer items-center rounded-pill border px-4 text-[13px] whitespace-nowrap transition-colors duration-(--duration-fast) ease-luxe md:h-10 after:absolute after:inset-x-0 after:-inset-y-[3px] after:content-[''] md:after:-inset-y-0.5";
const idle = 'border-line bg-white text-brown hover:border-brown';
const active = 'border-brown bg-brown text-ivory';

/**
 * "All · Kurti sets · Co-ords · New In · Sale": a horizontal scroller. Sub-collection chips
 * filter this page (instantly, through the listing state); New In and Sale link to their
 * collections.
 */
export function SubCategoryChips({
  chips,
  className,
}: {
  chips: SubCategoryChip[];
  className?: string;
}) {
  const listing = useListing();
  if (chips.length < 2) return null;

  return (
    <nav aria-label="Sub-categories" className={cn('min-w-0', className)}>
      {/* py keeps the 44px hit areas inside the scroller, which clips on both axes. */}
      <ul className="scrollbar-none flex gap-2 overflow-x-auto py-1 md:py-0.5">
        {chips.map((chip) => (
          <li key={chip.kind === 'sub' ? (chip.handle ?? 'all') : chip.href} className="shrink-0">
            {chip.kind === 'sub' ? (
              <button
                type="button"
                aria-pressed={listing.state.sub === chip.handle}
                onClick={() => listing.setSub(chip.handle)}
                className={cn(chipClasses, listing.state.sub === chip.handle ? active : idle)}
              >
                {chip.label}
              </button>
            ) : (
              <Link href={chip.href} className={cn(chipClasses, idle)}>
                {chip.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
