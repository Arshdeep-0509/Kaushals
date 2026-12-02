import { notFound } from 'next/navigation';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { ROUTES } from '@/lib/constants';
import { getCollection, getCollectionNeighbours, getCollections } from '@/lib/data';
import { env } from '@/lib/env';
import { parseListingParams, type RawParams } from '@/lib/listing/url-state';
import type { Collection, CollectionNeighbours } from '@/lib/types';
import { cn } from '@/lib/utils';

import { Breadcrumbs, type BreadcrumbItem } from './breadcrumbs';
import { FilterSidebar } from './filter-sidebar';
import { ListingProvider } from './listing-provider';
import { ListingResults } from './listing-results';
import { ListingToolbar } from './listing-toolbar';
import { MobileListingBar } from './mobile-listing-bar';
import { SortSelect } from './sort-select';
import type { SubCategoryChip } from './sub-category-chips';

type ListingPageProps = {
  handle: string;
  searchParams: Promise<RawParams>;
};

/** Home / Shop / …ancestors / current. The "all" collection is the Shop page itself. */
function breadcrumbTrail(collection: Collection, collections: Collection[]): BreadcrumbItem[] {
  const href = (c: Collection) => (c.handle === 'all' ? ROUTES.shop : ROUTES.collection(c.handle));
  const chain: Collection[] = [];
  for (
    let c: Collection | undefined = collection;
    c && c.handle !== 'all' && !chain.includes(c);
    c = collections.find((p) => p.handle === c?.parent)
  ) {
    chain.unshift(c);
  }
  return [
    { label: 'Home', href: ROUTES.home },
    { label: 'Shop', href: ROUTES.shop },
    ...chain.map((c) => ({ label: c.title, href: href(c) })),
  ];
}

/** Sibling collections offered as link chips after the sub-collections. */
const SIBLING_CHIPS = [
  { handle: 'new-arrivals', label: 'New In' },
  { handle: 'sale', label: 'Sale' },
] as const;

const sentenceCase = (title: string) => title.charAt(0) + title.slice(1).toLowerCase();

/**
 * "All", this collection's children (filter in place via ?sub=), then New In and Sale as
 * links to those collections. Empty when there is nothing to choose between.
 */
function subCategoryChips(handle: string, neighbours: CollectionNeighbours | null) {
  if (!neighbours) return [];
  const chips: SubCategoryChip[] = [
    { kind: 'sub', handle: null, label: 'All' },
    ...neighbours.children.map((c): SubCategoryChip => ({
      kind: 'sub',
      handle: c.handle,
      label: sentenceCase(c.title),
    })),
  ];
  if (handle !== 'all') {
    for (const sibling of SIBLING_CHIPS) {
      if (neighbours.siblings.some((c) => c.handle === sibling.handle)) {
        chips.push({ kind: 'link', href: ROUTES.collection(sibling.handle), label: sibling.label });
      }
    }
  }
  return chips.length > 1 ? chips : [];
}

/**
 * Listing page body for /shop and /shop/[collection]. Reads searchParams, so render it
 * inside <Suspense>.
 * - lg+: title row with Sort, sticky filter sidebar + results.
 * - md–lg: sticky toolbar (Filters drawer, sub-category chips, Sort), 3-column grid.
 * - < md: sub-category chips, 2-column grid, fixed Sort | Filter bar with sheets.
 * Every layout reads and writes the same URL state, so resizing keeps the filters.
 */
export async function ListingPage({ handle, searchParams }: ListingPageProps) {
  const state = parseListingParams(await searchParams);
  const [result, collections, neighbours] = await Promise.all([
    getCollection(handle, state),
    getCollections(),
    getCollectionNeighbours(handle),
  ]);
  if (!result) notFound();

  const { collection, filterGroups } = result;
  const source = { handle, total: result.total, groups: filterGroups };

  return (
    <div className="container-site pt-4 pb-8 md:pt-6 md:pb-16 lg:pb-24">
      <Breadcrumbs
        items={breadcrumbTrail(collection, collections)}
        siteUrl={env.NEXT_PUBLIC_SITE_URL}
        className="text-xs md:text-[13px]"
      />

      {collection.banner ? (
        <ImagePlaceholder
          ratio="1440/220"
          image={collection.banner}
          sizes="(min-width: 1440px) 1360px, 100vw"
          className="mt-6 mb-7 hidden lg:block"
        />
      ) : null}

      <ListingProvider state={result.state}>
        <div
          className={cn(
            'mt-1.5 md:mt-3 md:mb-5 lg:mb-0',
            'lg:flex lg:flex-wrap lg:items-baseline lg:justify-between lg:gap-4 lg:border-b lg:border-gold-soft lg:pb-5',
            collection.banner ? 'lg:mt-0' : 'lg:mt-6',
          )}
        >
          <h1 className="text-h1">
            {collection.title}{' '}
            {/* "Kurti · 18 items" on mobile, "Kurti — 18 items" from md (the dot is CSS). */}
            <span className="font-sans text-sm text-brown-soft max-md:before:content-['·_'] md:text-[15px]">
              <span className="max-md:hidden">— </span>
              {result.total} {result.total === 1 ? 'item' : 'items'}
            </span>
          </h1>
          <SortSelect className="hidden lg:flex" />
        </div>

        <ListingToolbar chips={subCategoryChips(handle, neighbours)} source={source} />

        <div className="pt-2 md:pt-0 lg:flex lg:gap-10 lg:pt-6">
          <FilterSidebar groups={filterGroups} className="hidden w-[260px] lg:block xl:w-[280px]" />
          <ListingResults
            handle={handle}
            products={result.products}
            total={result.total}
            pageInfo={result.pageInfo}
            filterGroups={filterGroups}
            title={collection.title}
          />
        </div>

        <MobileListingBar source={source} />
      </ListingProvider>
    </div>
  );
}
