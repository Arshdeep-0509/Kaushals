'use client';

import * as React from 'react';

import { getWishlistCards } from '@/app/actions/wishlist';
import { ImagePlaceholder } from '@/components/common/image-placeholder';
import type { ProductCardData } from '@/lib/types';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

/** "(3)" next to the mobile Wishlist tile. Nothing until the list is known, or when empty. */
export function WishlistCount() {
  const { count } = useWishlist();
  return count ? <span className="text-xs font-normal text-brown-soft">({count})</span> : null;
}

/** Overview card: how many pieces are saved, and photos of the newest three. */
export function WishlistSummary() {
  const { items, count } = useWishlist();
  const key = items
    .slice(0, 3)
    .map((i) => i.handle)
    .join(',');
  const [cards, setCards] = React.useState<ProductCardData[]>([]);

  React.useEffect(() => {
    if (!key) return;
    let cancelled = false;
    getWishlistCards(key.split(','))
      .then((next) => {
        if (!cancelled) setCards(next);
      })
      .catch(() => undefined); // the count and link still work
    return () => {
      cancelled = true;
    };
  }, [key]);

  return (
    <>
      <p className="text-[15px] text-brown">
        {count ? `${count} ${count === 1 ? 'piece' : 'pieces'} saved` : 'Nothing saved yet.'}
      </p>
      {count ? (
        <ul className="flex min-h-[84px] gap-2" aria-hidden>
          {cards.slice(0, Math.min(3, count)).map((card) => (
            <li key={card.handle} className="w-16">
              {card.images[0] ? (
                <ImagePlaceholder
                  ratio="3/4"
                  image={card.images[0]}
                  sizes="64px"
                  label="3:4"
                  decorative
                  className="[&_span]:text-[9px] [&_svg]:hidden"
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
