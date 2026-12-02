'use client';

import * as React from 'react';

import { getCardsForHandles } from '@/app/actions/products';
import { ProductCard } from '@/components/common/product-card';
import { ProductRail } from '@/components/common/product-rail';
import { readRecentlyViewed } from '@/lib/recently-viewed';
import type { ProductCardData } from '@/lib/types';

import { RecommendationHeading, recommendationSection } from './recommendation-heading';

const MAX = 8;

/**
 * Products seen before this one (localStorage, newest first), as a rail of small cards:
 * 20% / 30% / 40% wide. Renders nothing until there is at least one other product.
 */
export function RecentlyViewed({ current }: { current: string }) {
  const [cards, setCards] = React.useState<ProductCardData[]>([]);

  React.useEffect(() => {
    const handles = readRecentlyViewed()
      .filter((handle) => handle !== current)
      .slice(0, MAX);
    if (handles.length === 0) return;
    let live = true;
    void getCardsForHandles(handles).then((result) => {
      if (live) setCards(result);
    });
    return () => {
      live = false;
    };
  }, [current]);

  if (cards.length === 0) return null;

  return (
    <section aria-labelledby="recently-viewed" className={recommendationSection}>
      <RecommendationHeading id="recently-viewed" title="Recently Viewed" />
      <ProductRail
        label="Recently viewed"
        itemBasis={{ base: '40%', md: '30%', lg: '20%' }}
        // Desktop arrows only when there is more than one view's worth (5 at 20%).
        arrows={cards.length > 5}
      >
        {cards.map((card) => (
          <ProductCard
            key={card.handle}
            product={card}
            variant="compact"
            showQuickAdd={false}
            sizes="(min-width: 1024px) 20vw, (min-width: 768px) 30vw, 40vw"
          />
        ))}
      </ProductRail>
    </section>
  );
}
