import { Suspense } from 'react';

import { ListingPage } from '@/components/listing/listing-page';
import { ListingSkeleton } from '@/components/listing/listing-skeleton';

import { listingMetadata } from './listing-metadata';

export async function generateMetadata() {
  return listingMetadata('all');
}

/** All Products: the "all" collection (Category filter included). */
export default function ShopPage({ searchParams }: PageProps<'/shop'>) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <ListingPage handle="all" searchParams={searchParams} />
    </Suspense>
  );
}
