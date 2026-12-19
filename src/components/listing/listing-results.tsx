'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle } from 'lucide-react';

import { loadMoreProducts } from '@/app/actions/listing';
import { ProductCard } from '@/components/common/product-card';
import { SkeletonCard } from '@/components/common/skeletons';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { Button } from '@/components/ui/button';
import type { FilterGroup } from '@/lib/listing/filters';
import { PAGE_SIZE } from '@/lib/listing/pagination';
import {
  activeFilterCount,
  serializeListingState,
  setPage,
  type ListingScope,
} from '@/lib/listing/state';
import type { CollectionResult, PageInfo, ProductCardData } from '@/lib/types';
import { cn } from '@/lib/utils';

import { AppliedChips } from './applied-chips';
import { CollectionEmpty, NoMatches } from './listing-empty';
import { useListing } from './listing-provider';
import { TrackedList } from '@/components/analytics/tracked-list';

type ListingResultsProps = {
  /** The collection or search query being listed ("load more" fetches from it). */
  scope: ListingScope;
  products: ProductCardData[];
  total: number;
  pageInfo: PageInfo;
  filterGroups: FilterGroup[];
  /** Collection name for the region label, e.g. "Kurti". */
  title: string;
  /** No matches: the single removal that brings back the most pieces. */
  suggestion: CollectionResult['suggestion'];
};

/** Pages appended client-side, valid only for the server `products` they extend. */
type Appended = { base: ProductCardData[]; products: ProductCardData[]; pageInfo: PageInfo };

/** Stand-ins appended while "Load more" fetches: 4, or 3 where the grid has 3 columns. */
const LOADING_CARDS = ['', '', '', 'md:hidden 2xl:block'];

const GRID =
  // Mobile: 12px gutters (the container's 20px less 8px).
  '-mx-2 grid grid-cols-2 gap-x-2.5 gap-y-6 md:mx-0 md:grid-cols-3 md:gap-x-4 md:gap-y-8 lg:gap-x-6 lg:gap-y-10 2xl:grid-cols-4';

const CARD_SIZES =
  '(min-width: 1440px) 18vw, (min-width: 1024px) 22vw, (min-width: 768px) 33vw, 50vw';

/**
 * Results column: pending line, applied chips, grid and "Load more".
 *
 * Cards stagger in on the first render only; after a filter change the grid dims to 60%
 * (150ms) under the gold progress line while the server renders, then swaps (no skeletons).
 * While "Load more" fetches, skeleton cards hold the next row. "Load more" appends the next page via a server
 * action, then replaces the URL with ?page=N so refresh, back and shared links keep the
 * same products (the server renders pages 1..N for that URL).
 */
export function ListingResults({
  scope,
  products,
  total,
  pageInfo,
  filterGroups,
  title,
  suggestion,
}: ListingResultsProps) {
  const listing = useListing();
  const router = useRouter();
  const [appended, setAppended] = React.useState<Appended | null>(null);
  const [loading, startLoading] = React.useTransition();
  const regionRef = React.useRef<HTMLElement>(null);
  const endRef = React.useRef<HTMLParagraphElement>(null);

  // Cards on the first paint stagger in. The first new server result (a filter or sort
  // change) switches the stagger off for good: later changes fade instead.
  const [firstProducts] = React.useState(products);
  const [staggered, setStaggered] = React.useState(() => new Set(products.map((p) => p.handle)));
  if (products !== firstProducts && staggered.size > 0) setStaggered(new Set());

  // When the last page arrives the button unmounts: move focus to the end message.
  const focusEnd = React.useRef(false);

  // A new server render (filters, sort, ?page) supersedes anything appended locally.
  const current = appended?.base === products ? appended : null;
  const shown = current ? [...products, ...current.products] : products;
  const info = current?.pageInfo ?? pageInfo;
  const hasMore = info.hasNextPage && shown.length < total;

  const loadMore = () => {
    if (loading || !info.endCursor) return;
    const cursor = info.endCursor;
    const query = serializeListingState({ ...listing.state, page: 1 });
    startLoading(async () => {
      const next = await loadMoreProducts(scope, query, cursor);
      startLoading(() => {
        setAppended({
          base: products,
          products: [...(current?.products ?? []), ...next.products],
          pageInfo: next.pageInfo,
        });
        const page = Math.ceil((shown.length + next.products.length) / PAGE_SIZE);
        router.replace(listing.hrefFor(setPage(listing.state, page)), { scroll: false });
        focusEnd.current = !next.pageInfo.hasNextPage;
      });
    });
  };

  React.useEffect(() => {
    if (!hasMore && focusEnd.current) {
      focusEnd.current = false;
      endRef.current?.focus();
    }
  }, [hasMore]);

  return (
    <TrackedList
      id={'search' in scope ? 'search' : scope.collection}
      name={'search' in scope ? 'Search results' : title}
      products={shown}
      className="relative min-w-0 flex-1"
    >
      <section
        ref={regionRef}
        tabIndex={-1}
        aria-label={`${title} products`}
        aria-busy={listing.isPending}
        className="relative min-w-0 flex-1 outline-none"
      >
        <div aria-hidden className="absolute inset-x-0 -top-3 h-0.5 overflow-hidden">
          {listing.isPending ? (
            <div className="h-full w-2/5 animate-progress bg-gold motion-reduce:w-full motion-reduce:animate-none" />
          ) : null}
        </div>

        {/* Card titles are h3: keep the outline whole where the sidebar (and its h2) is hidden. */}
        <h2 className="sr-only">{title} products</h2>

        <AppliedChips groups={filterGroups} fallbackFocus={regionRef} />

        <div
          className={cn(
            'transition-opacity duration-(--duration-fast) ease-luxe',
            listing.isPending && 'opacity-60',
          )}
        >
          {shown.length === 0 ? (
            activeFilterCount(listing.state) > 0 ? (
              <NoMatches
                suggestion={suggestion}
                onRemove={(chip) => {
                  listing.toggle(chip.group, chip.value);
                  regionRef.current?.focus();
                }}
                onClearAll={() => {
                  listing.clearAll();
                  regionRef.current?.focus();
                }}
              />
            ) : (
              <CollectionEmpty />
            )
          ) : (
            // amount 0: a 24-card grid is taller than a phone screen many times over, so any
            // share of it (the default 15%) may never be on screen at once.
            <Stagger as="ul" count={staggered.size} amount={0} className={GRID}>
              {shown.map((product, index) => {
                const card = (
                  <ProductCard
                    product={product}
                    variant="responsive"
                    imageSlider
                    imageSwipe
                    showQuickAdd={false}
                    priority={index < 3}
                    sizes={CARD_SIZES}
                  />
                );
                return staggered.has(product.handle) ? (
                  <StaggerItem key={product.handle} as="li" className="min-w-0">
                    {card}
                  </StaggerItem>
                ) : (
                  <li key={product.handle} className="min-w-0">
                    {card}
                  </li>
                );
              })}
              {loading
                ? LOADING_CARDS.map((visibility, index) => (
                    <li key={`loading-${index}`} className={cn('min-w-0', visibility)}>
                      <SkeletonCard />
                    </li>
                  ))
                : null}
            </Stagger>
          )}
        </div>

        {shown.length > 0 ? (
          <div className="flex flex-col items-center gap-3 pt-8 md:gap-3.5 md:pt-10 lg:pt-14">
            <p className="text-13 text-brown-soft" aria-live="polite">
              Showing {shown.length} of {total}
            </p>
            <div aria-hidden className="h-0.5 w-[180px] bg-gold-soft md:w-[220px]">
              <div
                className="h-full origin-left bg-brown transition-[scale] duration-(--duration-base) ease-luxe"
                style={{ scale: `${Math.min(1, shown.length / Math.max(1, total))} 1` }}
              />
            </div>
            {hasMore ? (
              <Button
                variant="outline"
                onClick={loadMore}
                aria-disabled={loading || undefined}
                className="mt-1 h-13 w-full px-11 md:w-auto"
              >
                {loading ? (
                  <>
                    <LoaderCircle
                      className="size-[18px] motion-safe:animate-spin"
                      strokeWidth={1.4}
                      aria-hidden
                    />
                    Loading…
                  </>
                ) : (
                  'Load more'
                )}
              </Button>
            ) : (
              <p ref={endRef} tabIndex={-1} className="text-13 text-brown outline-offset-4">
                You’ve seen all {total} {total === 1 ? 'piece' : 'pieces'}
              </p>
            )}
          </div>
        ) : null}
      </section>
    </TrackedList>
  );
}
