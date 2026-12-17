'use client';

import * as React from 'react';
import Link from 'next/link';

import { HELP_NAV } from '@/lib/constants';
import { cn } from '@/lib/utils';

/**
 * Links between the content pages. Below lg: pills, a centred wrap on tablet and a
 * scrolling row on mobile (the current one is scrolled into view). lg: a sidebar, or pills
 * again with `pillsOnly` for pages that use the full width (about).
 */
export function HelpNav({ current, pillsOnly }: { current: string; pillsOnly?: boolean }) {
  const rowRef = React.useRef<HTMLUListElement>(null);

  React.useEffect(() => {
    const row = rowRef.current;
    const active = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row || !active || row.scrollWidth <= row.clientWidth) return;
    // Only the row scrolls; scrollIntoView could move the page too.
    const box = active.getBoundingClientRect();
    row.scrollLeft += box.left - (row.clientWidth - box.width) / 2;
  }, [current]);

  return (
    <nav
      aria-label="Help pages"
      className={cn(
        'border-b border-gold-soft',
        !pillsOnly && 'lg:sticky lg:top-27 lg:w-[200px] lg:shrink-0 lg:self-start lg:border-b-0',
        !pillsOnly && 'lg:transition-[top] [:root:has(header[data-hidden])_&]:lg:top-6',
      )}
    >
      <ul
        ref={rowRef}
        className={cn(
          'relative scrollbar-none flex gap-2 overflow-x-auto px-5 py-4 md:flex-wrap md:justify-center md:overflow-visible md:px-8 md:py-5',
          !pillsOnly && 'lg:flex-col lg:gap-1 lg:p-0',
        )}
      >
        {HELP_NAV.map(({ label, short, href }) => {
          const active = href === current;
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-[38px] items-center rounded-full border px-3.5 text-[13px] transition-colors duration-(--duration-fast) ease-luxe md:h-10 md:px-4 md:text-sm',
                  // 44px tap target around the pill.
                  'after:absolute after:inset-x-0 after:-inset-y-1',
                  active
                    ? 'border-brown bg-brown text-ivory'
                    : 'border-line text-brown hover:border-brown',
                  !pillsOnly &&
                    'lg:h-auto lg:min-h-11 lg:rounded-none lg:border-0 lg:border-l-2 lg:bg-transparent lg:px-3 lg:text-[15px] lg:text-brown lg:hover:text-ink',
                  !pillsOnly &&
                    (active ? 'lg:border-gold lg:font-medium' : 'lg:border-transparent'),
                )}
              >
                {short ? (
                  <>
                    <span className={cn(!pillsOnly && 'lg:hidden')}>{short}</span>
                    {pillsOnly ? null : <span className="max-lg:hidden">{label}</span>}
                  </>
                ) : (
                  label
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
