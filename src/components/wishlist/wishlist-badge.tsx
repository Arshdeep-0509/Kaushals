'use client';

import { cn } from '@/lib/utils';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

/**
 * Gold count badge for wishlist icons, styled like the bag's. Hidden at 0, and on the
 * server and during hydration (the list lives in localStorage). Position it with
 * `className` (absolute offsets).
 */
export function WishlistBadge({ className }: { className?: string }) {
  const { count } = useWishlist();
  if (count <= 0) return null;
  return (
    <span
      aria-hidden
      className={cn(
        'absolute grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] leading-none font-medium tracking-normal text-ink',
        className,
      )}
    >
      {count}
    </span>
  );
}
