'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';

import { notify } from '@/components/ui/notify';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { WishlistOptions } from '@/lib/wishlist/store';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

type WishlistButtonProps = {
  handle: string;
  /**
   * overlay: 44px, on product images (cards, mobile gallery); `surface` picks a transparent
   * button or an ivory/90% circle. outline: square with a 1px brown border (buy panel, buy bar).
   */
  variant?: 'overlay' | 'outline';
  /** outline only: 52px (mobile buy bar) or 54px / 56px from lg (buy panel). */
  size?: 'sm' | 'md';
  surface?: 'none' | 'circle';
  /** Colour / variant the shopper is looking at, saved with the item. */
  options?: WishlistOptions;
  /** Id of the product name, so "Add to wishlist" says which product. */
  describedBy?: string;
  /** Toast on toggle (off where a toast cannot be reached, e.g. inside a modal). */
  toast?: boolean;
  className?: string;
};

/**
 * The wishlist heart (lucide Heart, 20px, stroke 1.4; filled brown when saved). Renders
 * unfilled on the server and during hydration (the list lives in localStorage), then fills
 * without moving anything. Saving pops the heart (1 -> 1.15 -> 1, none with reduced motion)
 * and toasts "Saved to wishlist · View"; removing toasts "Removed from wishlist · Undo".
 */
export function WishlistButton({
  handle,
  variant = 'overlay',
  size = 'md',
  surface = 'none',
  options,
  describedBy,
  toast = true,
  className,
}: WishlistButtonProps) {
  const wishlist = useWishlist();
  const router = useRouter();
  const saved = wishlist.has(handle);
  // Bumps on each save by this button: remounting the icon replays the pop.
  const [pop, setPop] = React.useState(0);

  const onClick = (event: React.MouseEvent) => {
    // Cards: the heart sits over the card's stretched link.
    event.preventDefault();
    event.stopPropagation();
    if (saved) {
      const removed = wishlist.remove(handle);
      if (toast && removed) {
        notify('Removed from wishlist', {
          action: { label: 'Undo', onClick: () => wishlist.restore(removed) },
        });
      }
    } else {
      wishlist.add(handle, options);
      setPop((n) => n + 1);
      if (toast) {
        notify('Saved to wishlist', {
          action: { label: 'View', onClick: () => router.push(ROUTES.wishlist) },
        });
      }
    }
  };

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-describedby={describedBy}
      onClick={onClick}
      data-saved={saved || undefined}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center text-brown transition-colors duration-(--duration-fast) ease-luxe',
        variant === 'overlay'
          ? cn('size-11 hover:text-ink', surface === 'circle' && 'rounded-full bg-ivory/90')
          : cn(
              'border border-brown bg-transparent hover:bg-sand',
              size === 'sm' ? 'size-[52px]' : 'size-[54px] lg:size-14',
            ),
        className,
      )}
    >
      <Heart
        key={pop}
        className={cn(
          'size-5 transition-[fill] duration-(--duration-fast) ease-luxe',
          saved
            ? 'fill-brown'
            : variant === 'overlay' && surface === 'none'
              ? 'fill-ivory'
              : 'fill-transparent',
          pop > 0 && saved && 'motion-safe:animate-heart-pop',
        )}
        strokeWidth={1.4}
        aria-hidden
      />
    </button>
  );
}
