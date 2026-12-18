import Link from 'next/link';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { BackToTop } from '@/components/listing/back-to-top';
import { FilterSidebar } from '@/components/listing/filter-sidebar';
import { ListingProvider } from '@/components/listing/listing-provider';
import { ListingResults } from '@/components/listing/listing-results';
import { ListingToolbar } from '@/components/listing/listing-toolbar';
import { MobileListingBar } from '@/components/listing/mobile-listing-bar';
import { SortSelect } from '@/components/listing/sort-select';
import { MEGA_MENU, ROUTES, TRENDING_SEARCHES } from '@/lib/constants';
import { getCollection, searchProducts } from '@/lib/data';
import { parseListingParams, type RawParams } from '@/lib/listing/url-state';

import { SearchField } from './search-field';
import { SearchNoResults, searchPill, searchSectionHeading } from './search-no-results';
import { Breadcrumbs } from '@/components/common/breadcrumbs';

/** The q param, trimmed; '' when missing. */
export function queryParam(params: RawParams): string {
  const raw = params instanceof URLSearchParams ? params.get('q') : params.q;
  return ((Array.isArray(raw) ? raw[0] : raw) ?? '').trim().slice(0, 100);
}

const CATEGORY_LINKS = MEGA_MENU.columns[0]?.links.filter((l) => l.href !== ROUTES.shop) ?? [];

/** Brings the mobile tab bar back on /search when there is no Sort | Filter bar. */
const ShowTabBar = () => <span hidden data-show-tab-bar="" />;

/** Noindex: the trail without BreadcrumbList data. */
const SEARCH_TRAIL = [
  { label: 'Home', href: ROUTES.home },
  { label: 'Search', href: ROUTES.search },
];

const frame = 'container-site pt-5 pb-8 md:pt-8 md:pb-16 lg:pb-24';

/**
 * /search body. Reads searchParams, so render it inside <Suspense>.
 * - No query: trending searches and category tiles.
 * - No matches: the no-results state (pills, popular pieces).
 * - Matches: the listing layout over the results (sidebar with Category, tablet Filters
 *   drawer, mobile Sort | Filter bar, chips, grid, load more). Filters that hide every
 *   match show the listing's own empty state instead.
 */
export async function SearchPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const params = await searchParams;
  const query = queryParam(params);

  if (!query) {
    return (
      <div className={frame}>
        <ShowTabBar />
        <Breadcrumbs items={SEARCH_TRAIL} className="mb-4 md:mb-5" />
        <SearchField defaultValue="" />
        <h1 className="mt-6 text-h1 md:mt-8">Search</h1>
        <section aria-labelledby="search-trending" className="mt-6 flex flex-col gap-3">
          <h2 id="search-trending" className={searchSectionHeading}>
            Trending
          </h2>
          <ul className="flex flex-wrap gap-2">
            {TRENDING_SEARCHES.map((term) => (
              <li key={term}>
                <Link href={ROUTES.searchFor(term)} className={searchPill}>
                  {term}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="search-categories" className="mt-8 flex flex-col gap-3 md:mt-10">
          <h2 id="search-categories" className={searchSectionHeading}>
            Shop by category
          </h2>
          <ul className="grid max-w-[900px] grid-cols-3 gap-2.5 md:gap-5">
            {CATEGORY_LINKS.map((c) => (
              <li key={c.href}>
                <Link href={c.href} className="flex flex-col gap-2 text-brown md:gap-3">
                  <ImagePlaceholder ratio="3/4" label={`${c.label} · 3:4`} decorative />
                  <span className="font-display text-base max-md:text-center md:text-lg">
                    {c.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    );
  }

  const state = parseListingParams(params);
  const result = await searchProducts(query, state);

  if (result.matchCount === 0) {
    const popular = (await getCollection('bestsellers', undefined, { first: 4 }))?.products ?? [];
    return (
      <div className={frame}>
        <ShowTabBar />
        <Breadcrumbs items={SEARCH_TRAIL} className="mb-4 md:mb-5" />
        <SearchField defaultValue={query} />
        <SearchNoResults query={query} popular={popular} titleAs="h1" className="mt-8 md:mt-10" />
      </div>
    );
  }

  const scope = { search: query };
  const source = { scope, total: result.total, groups: result.filterGroups };

  return (
    <div className={frame}>
      <Breadcrumbs items={SEARCH_TRAIL} className="mb-4 md:mb-5" />
      <SearchField defaultValue={query} />
      {/* Keyed by query: a new search starts a fresh listing (stagger, appended pages). */}
      <ListingProvider key={query} state={result.state}>
        <div className="mt-5 md:mt-7 md:mb-5 lg:mb-0 lg:flex lg:flex-wrap lg:items-end lg:justify-between lg:gap-x-8 lg:gap-y-4 lg:border-b lg:border-gold-soft lg:pb-5">
          <h1 className="text-h1">
            Results for &ldquo;{query}&rdquo;{' '}
            <span className="font-sans text-sm text-brown-soft max-md:before:content-['·_'] md:text-15">
              <span className="max-md:hidden">— </span>
              {result.total} {result.total === 1 ? 'piece' : 'pieces'}
            </span>
          </h1>
          <SortSelect className="hidden lg:flex" />
        </div>

        <ListingToolbar chips={[]} source={source} />

        <div className="pt-4 md:pt-0 lg:flex lg:gap-10 lg:pt-6">
          <FilterSidebar
            groups={result.filterGroups}
            className="hidden w-[260px] lg:block xl:w-[280px]"
          />
          <ListingResults
            scope={scope}
            products={result.products}
            total={result.total}
            pageInfo={result.pageInfo}
            filterGroups={result.filterGroups}
            title="Search"
            suggestion={result.suggestion}
          />
        </div>

        <MobileListingBar source={source} />
      </ListingProvider>
      <BackToTop />
    </div>
  );
}
