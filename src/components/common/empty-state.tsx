import * as React from 'react';
import type { LucideIcon } from 'lucide-react';

import { ProductCard } from '@/components/common/product-card';
import { ProductGrid } from '@/components/common/product-grid';
import type { ProductCardData } from '@/lib/types';
import { cn } from '@/lib/utils';

/*
 * The one empty state: gold line icon, Playfair title, one short line, actions, and
 * optionally four product cards to keep browsing. Bag, wishlist, orders and search no
 * results all use it; listing filter states (NoMatches, CollectionEmpty) build on the same
 * type and spacing inside their dashed frame.
 */
export function EmptyState({
  icon: Icon,
  title,
  titleAs: Title = 'h2',
  text,
  actions,
  products,
  className,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  titleAs?: 'h1' | 'h2' | 'p';
  text?: React.ReactNode;
  /** Buttons; the first is the primary action. */
  actions?: React.ReactNode;
  /** Up to four cards below, with an optional heading ("Bestsellers"). */
  products?: { heading?: string; items: ProductCardData[] };
  className?: string;
}) {
  const id = React.useId();
  const items = products?.items.slice(0, 4) ?? [];
  return (
    <div className={cn('flex flex-col items-center text-center', className)}>
      {Icon ? <Icon className="mb-4 size-12 text-gold-deep" strokeWidth={1} aria-hidden /> : null}
      <Title className="font-display text-2xl text-brown">{title}</Title>
      {text ? <p className="mt-2 text-sm text-brown-soft md:text-15">{text}</p> : null}
      {actions ? (
        <div className="mt-6 flex w-full flex-col items-center gap-2.5 md:w-auto md:flex-row md:gap-3 [&>*]:h-13 [&>*]:w-full [&>*]:max-w-[320px] [&>*]:px-8 md:[&>*]:w-auto">
          {actions}
        </div>
      ) : null}
      {items.length ? (
        <section
          aria-labelledby={products?.heading ? id : undefined}
          aria-label={products?.heading ? undefined : 'Suggested pieces'}
          className="mt-12 w-full text-left md:mt-16"
        >
          {products?.heading ? (
            <h2
              id={id}
              className="mb-5 font-display text-2xl text-brown md:mb-6 md:text-center md:text-28"
            >
              {products.heading}
            </h2>
          ) : null}
          <ProductGrid
            aria-label={products?.heading ?? 'Suggested pieces'}
            className="max-md:-mx-2"
            // One row of four from md (two rows of two on mobile).
            columns={{ base: 2, md: 4, lg: 4 }}
          >
            {items.map((product) => (
              <ProductCard
                key={product.handle}
                product={product}
                variant="responsive"
                showQuickAdd={false}
                sizes="(min-width: 768px) 22vw, 50vw"
              />
            ))}
          </ProductGrid>
        </section>
      ) : null}
    </div>
  );
}
