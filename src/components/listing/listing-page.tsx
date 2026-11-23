import { notFound } from 'next/navigation';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { ROUTES } from '@/lib/constants';
import { getCollection, getCollections } from '@/lib/data';
import { env } from '@/lib/env';
import { parseListingParams, type RawParams } from '@/lib/listing/url-state';
import type { Collection } from '@/lib/types';

import { Breadcrumbs, type BreadcrumbItem } from './breadcrumbs';
import { FilterSidebar } from './filter-sidebar';
import { ListingProvider } from './listing-provider';
import { ListingResults } from './listing-results';
import { SortSelect } from './sort-select';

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

/**
 * Listing page body for /shop and /shop/[collection]. Reads searchParams, so render it
 * inside <Suspense>. Desktop layout: sticky filter sidebar + results (lg and up); below lg
 * the sidebar is hidden until the mobile/tablet filter sheet lands.
 */
export async function ListingPage({ handle, searchParams }: ListingPageProps) {
  const state = parseListingParams(await searchParams);
  const [result, collections] = await Promise.all([getCollection(handle, state), getCollections()]);
  if (!result) notFound();

  const { collection, filterGroups } = result;

  return (
    <div className="container-site pt-6 pb-24">
      <Breadcrumbs
        items={breadcrumbTrail(collection, collections)}
        siteUrl={env.NEXT_PUBLIC_SITE_URL}
      />

      {collection.banner ? (
        <ImagePlaceholder
          ratio="1440/220"
          image={collection.banner}
          sizes="(min-width: 1440px) 1360px, 100vw"
          className="mt-6 mb-7"
        />
      ) : null}

      <ListingProvider state={result.state}>
        <div
          className={
            'flex flex-wrap items-baseline justify-between gap-4 border-b border-gold-soft pb-5' +
            (collection.banner ? '' : ' mt-6')
          }
        >
          <h1 className="text-h1">
            {collection.title}{' '}
            <span className="font-sans text-[15px] text-brown-soft">
              — {result.total} {result.total === 1 ? 'item' : 'items'}
            </span>
          </h1>
          <SortSelect />
        </div>

        <div className="flex gap-10 pt-6">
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
      </ListingProvider>
    </div>
  );
}
