import { notFound } from 'next/navigation';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { ROUTES } from '@/lib/constants';
import { getCollection, getCollectionNeighbours, getCollections } from '@/lib/data';
import { env } from '@/lib/env';
import { parseListingParams, type RawParams } from '@/lib/listing/url-state';
import type { Collection, CollectionNeighbours } from '@/lib/types';
import { cn } from '@/lib/utils';

import { BackToTop } from './back-to-top';
import { Breadcrumbs, type BreadcrumbItem } from './breadcrumbs';
import { ExpandableText } from './expandable-text';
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

/** Curated collections offered as link chips after the sub-collections. */
const LINK_CHIPS = [
  { handle: 'new-arrivals', label: 'New In' },
  { handle: 'sale', label: 'Sale' },
] as const;

const sentenceCase = (title: string) => title.charAt(0) + title.slice(1).toLowerCase();

/**
 * "All", the collection's product-type or sub-collection children (filter in place via
 * ?sub=), then New In and Sale as links. /shop: All · Kurti · Lehenga · Saree · New In · Sale.
 * Empty when there is nothing to choose between.
 */
function subCategoryChips(handle: string, neighbours: CollectionNeighbours | null) {
  if (!neighbours) return [];
  const chips: SubCategoryChip[] = [
    { kind: 'sub', handle: null, label: 'All' },
    ...neighbours.children
      .filter((c) => c.kind === 'category' || c.kind === 'sub')
      .map((c): SubCategoryChip => ({
        kind: 'sub',
        handle: c.handle,
        label: sentenceCase(c.title),
      })),
  ];
  const nearby = [...neighbours.children, ...neighbours.siblings];
  for (const link of LINK_CHIPS) {
    if (link.handle !== handle && nearby.some((c) => c.handle === link.handle)) {
      chips.push({ kind: 'link', href: ROUTES.collection(link.handle), label: link.label });
    }
  }
  return chips.length > 1 ? chips : [];
}

/** Banner crops per breakpoint (ImagePlaceholder labels until real art exists). */
const BANNERS = [
  {
    ratio: '390/160',
    label: 'Collection banner · 390×160',
    className: 'md:hidden',
    sizes: '100vw',
  },
  {
    ratio: '834/200',
    label: 'Collection banner · 834×200',
    className: 'hidden md:block lg:hidden',
    sizes: '100vw',
  },
  {
    ratio: '1440/220',
    label: 'Collection banner · 1440×220',
    className: 'hidden lg:block',
    sizes: '(min-width: 1440px) 1360px, 100vw',
  },
] as const;

/**
 * Listing page body for /shop and /shop/[collection]. Reads searchParams, so render it
 * inside <Suspense>.
 * - lg+: title row with Sort, sticky filter sidebar + results.
 * - md–lg: sticky toolbar (Filters drawer, sub-category chips, Sort), 3-column grid.
 * - < md: sub-category chips, 2-column grid, fixed Sort | Filter bar with sheets.
 * Every layout reads and writes the same URL state, so resizing keeps the filters.
 *
 * Collection variants come from `collection.listing`: default sort (never in the URL), the
 * leading / hidden filter groups, an eyebrow, and on Sale an "Up to XX% off" strip.
 */
export async function ListingPage({ handle, searchParams }: ListingPageProps) {
  const collections = await getCollections();
  const meta = collections.find((c) => c.handle === handle);
  if (!meta) notFound();

  const { defaultSort } = meta.listing;
  const state = parseListingParams(await searchParams, { defaultSort });
  const [result, neighbours] = await Promise.all([
    getCollection(handle, state),
    getCollectionNeighbours(handle),
  ]);
  if (!result) notFound();

  const { collection, filterGroups } = result;
  const { eyebrow } = collection.listing;
  const source = {
    scope: { collection: handle },
    total: result.total,
    groups: filterGroups,
    initialGroup: collection.listing.leadFilter ?? 'colour',
  };
  const saleStrip =
    handle === 'sale' && result.maxDiscountPercent
      ? `Up to ${result.maxDiscountPercent}% off · limited time`
      : null;

  return (
    <div className="container-site pt-4 pb-8 md:pt-6 md:pb-16 lg:pb-24">
      <Breadcrumbs
        items={breadcrumbTrail(collection, collections)}
        siteUrl={env.NEXT_PUBLIC_SITE_URL}
        className="text-xs md:text-[13px]"
      />

      {collection.banner
        ? BANNERS.map((banner) => (
            <ImagePlaceholder
              key={banner.ratio}
              ratio={banner.ratio}
              image={collection.banner!}
              label={banner.label}
              sizes={banner.sizes}
              className={cn('mt-3 mb-4 md:mt-5 md:mb-5 lg:mt-6 lg:mb-7', banner.className)}
            />
          ))
        : null}

      <ListingProvider state={result.state} defaultSort={defaultSort}>
        <div
          className={cn(
            'md:mb-5 lg:mb-0',
            'lg:flex lg:flex-wrap lg:items-end lg:justify-between lg:gap-x-8 lg:gap-y-4 lg:border-b lg:border-gold-soft lg:pb-5',
            collection.banner ? 'mt-0' : 'mt-1.5 md:mt-3 lg:mt-6',
          )}
        >
          <div className="flex min-w-0 flex-col gap-1.5 md:gap-2">
            {eyebrow ? <p className="text-eyebrow">{eyebrow}</p> : null}
            <h1 className="text-h1">
              {collection.title}{' '}
              {/* "Kurti · 18 items" on mobile, "Kurti — 18 items" from md (the dot is CSS). */}
              <span className="font-sans text-sm text-brown-soft max-md:before:content-['·_'] md:text-[15px]">
                <span className="max-md:hidden">— </span>
                {result.total} {result.total === 1 ? 'item' : 'items'}
              </span>
            </h1>
            {saleStrip ? (
              <p className="self-start border border-sale/30 bg-white px-3 py-1.5 text-xs font-medium tracking-[0.18em] text-sale uppercase md:text-[13px]">
                {saleStrip}
              </p>
            ) : null}
            {collection.description ? (
              <ExpandableText className="max-w-[640px] text-sm leading-relaxed text-brown-soft md:text-[15px]">
                <p>{collection.description}</p>
              </ExpandableText>
            ) : null}
          </div>
          <SortSelect className="hidden lg:flex" />
        </div>

        <ListingToolbar chips={subCategoryChips(handle, neighbours)} source={source} />

        <div className="pt-2 md:pt-0 lg:flex lg:gap-10 lg:pt-6">
          <FilterSidebar groups={filterGroups} className="hidden w-[260px] lg:block xl:w-[280px]" />
          <ListingResults
            scope={source.scope}
            products={result.products}
            total={result.total}
            pageInfo={result.pageInfo}
            filterGroups={filterGroups}
            title={collection.title}
            suggestion={result.suggestion}
          />
        </div>

        <MobileListingBar source={source} />
      </ListingProvider>

      <SeoBlock collection={collection} />
      <BackToTop />
    </div>
  );
}

/** "About our …" copy at the foot of the page (above the footer); collapsed on mobile. */
function SeoBlock({ collection }: { collection: Collection }) {
  const subject = collection.handle === 'all' ? 'Kaushal’s' : `our ${collection.title}`;
  return (
    <section
      aria-labelledby="listing-about"
      className="mt-12 border-t border-gold-soft pt-8 md:mt-16 md:pt-10 lg:mt-20"
    >
      <h2 id="listing-about" className="text-h3">
        About {subject}
      </h2>
      <ExpandableText
        lines={3}
        className="mt-3 flex max-w-[760px] flex-col gap-3 text-sm leading-relaxed text-brown-soft md:text-[15px]"
      >
        <p>
          [SEO copy about {collection.title.toLowerCase()} — the fabrics we choose, the handwork
          behind each piece, how they fit and how to style them for everyday, festive and wedding
          wear.]
        </p>
        <p>
          [A second short paragraph on care, sizing help and delivery across India. Keep it useful
          to shoppers first and search engines second.]
        </p>
      </ExpandableText>
    </section>
  );
}
