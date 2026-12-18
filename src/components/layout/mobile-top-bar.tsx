import * as React from 'react';

import { cn } from '@/lib/utils';

import { OfflineBanner } from './offline-banner';

/*
 * The one mobile top bar for pages that replace the site header below md (product, bag,
 * order detail; they also render <OwnMobileHeader />). 56px, sticky, gold-soft rule, a 44px
 * action at the start, a centred title and up to three 44px actions at the end. The offline
 * banner hangs below it, as it does under the site header.
 */

/** 44px icon action for the bar. */
export const topBarAction =
  'relative grid size-11 cursor-pointer place-items-center text-brown transition-opacity duration-(--duration-fast) hover:opacity-80';

const COLUMNS = {
  1: 'grid-cols-[44px_1fr_44px]',
  2: 'grid-cols-[44px_1fr_44px_44px]',
  3: 'grid-cols-[44px_1fr_44px_44px_44px]',
} as const;

export function MobileTopBar({
  start,
  title,
  end = [],
  surface = 'white',
  className,
}: {
  start: React.ReactNode;
  title: React.ReactNode;
  /** 0–3 actions. With none, an empty cell keeps the title centred. */
  end?: React.ReactNode[];
  /** ivory: translucent over the page (product); white: solid (bag, order). */
  surface?: 'white' | 'ivory';
  className?: string;
}) {
  const count = Math.max(1, end.length) as keyof typeof COLUMNS;
  return (
    <div
      className={cn(
        'sticky top-0 z-(--z-header) grid h-14 items-center gap-0.5 border-b border-gold-soft px-1.5 md:hidden',
        COLUMNS[count],
        surface === 'white' ? 'bg-white' : 'bg-ivory/96 backdrop-blur-md',
        className,
      )}
    >
      {start}
      {title}
      {end.length ? end : <span aria-hidden />}
      <OfflineBanner />
    </div>
  );
}
