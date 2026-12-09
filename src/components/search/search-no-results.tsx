import { useId } from 'react';
import Link from 'next/link';
import { SearchX } from 'lucide-react';

import { ProductCard } from '@/components/common/product-card';
import { noResultLinks } from '@/lib/search/suggestions';
import type { ProductCardData } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Rounded suggestion pill (States boards: 40px, gold-line border). */
export const searchPill =
  'inline-flex h-10 items-center rounded-full border border-line bg-white px-4 text-sm text-brown transition-colors duration-(--duration-fast) ease-luxe hover:border-brown max-md:px-3.5';

export const searchSectionHeading =
  'text-xs font-medium tracking-[0.2em] text-brown-soft uppercase';

/**
 * "Popular right now" cards: 4 columns on desktop, 3 on tablet, 2 on mobile (one row each).
 * Pass at least 4 products.
 */
export function PopularGrid({ products }: { products: ProductCardData[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-2.5 gap-y-6 md:grid-cols-3 md:gap-x-3 lg:grid-cols-4">
      {products.slice(0, 4).map((product, i) => (
        <li
          key={product.handle}
          className={cn('min-w-0', i >= 2 && 'max-md:hidden', i >= 3 && 'md:max-lg:hidden')}
        >
          <ProductCard
            product={product}
            variant="compact"
            showQuickAdd={false}
            sizes="(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 50vw"
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * Search found nothing (States boards, section 1): icon, "No results for “q”", three pills
 * (closest category, a colour from the query or Bestsellers, New In) and popular pieces.
 * Left-aligned on desktop, centred below. Used by /search and the search overlay.
 */
export function SearchNoResults({
  query,
  popular,
  titleAs: Title = 'h2',
  className,
}: {
  query: string;
  popular: ProductCardData[];
  /** h1 on the /search page, h2 inside the overlay. */
  titleAs?: 'h1' | 'h2';
  className?: string;
}) {
  // Unique: the overlay's copy and the page's can be on screen together while it closes.
  const popularId = useId();
  return (
    <div className={cn('flex flex-col gap-8', className)}>
      <div className="flex flex-col items-center gap-2.5 text-center md:gap-3 lg:items-start lg:text-left">
        <SearchX className="size-8 text-gold-deep" strokeWidth={1.2} aria-hidden />
        <Title className="font-display text-[22px] leading-tight font-normal text-brown md:text-2xl">
          No results for &ldquo;{query}&rdquo;
        </Title>
        <p className="text-sm text-brown-soft md:text-[15px]">
          Check the spelling, or try one of these:
        </p>
        <ul className="flex flex-wrap justify-center gap-2 pt-1.5 lg:justify-start">
          {noResultLinks(query).map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={searchPill}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      {popular.length ? (
        <section aria-labelledby={popularId} className="flex flex-col gap-3.5">
          <h2 id={popularId} className={searchSectionHeading}>
            Popular right now
          </h2>
          <PopularGrid products={popular} />
        </section>
      ) : null}
    </div>
  );
}
