import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ListingSkeleton } from '@/components/listing/listing-skeleton';
import { queryParam, SearchPage } from '@/components/search/search-page';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

/** Search pages are never indexed; links on them are still followed. */
export async function generateMetadata({ searchParams }: PageProps<'/search'>): Promise<Metadata> {
  const query = queryParam(await searchParams);
  return buildMetadata({
    title: query ? `Search: ${query}` : 'Search',
    description: 'Search kurtis, lehengas and sarees.',
    path: ROUTES.search,
    noindex: true,
  });
}

export default function Search({ searchParams }: PageProps<'/search'>) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <SearchPage searchParams={searchParams} />
    </Suspense>
  );
}
