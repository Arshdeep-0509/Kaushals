'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';

import { useCart, useCartCount } from './cart-provider';

/**
 * Gold count badge for bag icons. Pops (scale 1 -> 1.2 -> 1, 300ms) when the shopper changes
 * the bag, not when the count first appears on load; never under reduced motion.
 * Position it with `className` (absolute offsets).
 */
export function CartBadge({ className }: { className?: string }) {
  const count = useCartCount();
  const { changeId } = useCart();
  if (count <= 0) return null;
  return (
    <span
      // Remounting on each change restarts the keyframes; changeId 0 = untouched, no pop.
      key={changeId}
      aria-hidden
      className={cn(
        'absolute grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] leading-none font-medium tracking-normal text-ink',
        changeId > 0 && 'motion-safe:animate-badge-pop',
        className,
      )}
    >
      {count}
    </span>
  );
}
