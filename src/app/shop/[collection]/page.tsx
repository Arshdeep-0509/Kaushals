import { Suspense } from 'react';

import { ListingPage } from '@/components/listing/listing-page';
import { ListingSkeleton } from '@/components/listing/listing-skeleton';
import { getCollections } from '@/lib/data';

import { listingMetadata } from '../listing-metadata';

export async function generateStaticParams() {
  const collections = await getCollections();
  return collections
    .filter((c) => c.handle !== 'all') // /shop renders the "all" collection
    .map((c) => ({ collection: c.handle }));
}

export async function generateMetadata({ params, searchParams }: PageProps<'/shop/[collection]'>) {
  const { collection } = await params;
  return listingMetadata(collection, searchParams);
}

async function CollectionListing({
  params,
  searchParams,
}: Pick<PageProps<'/shop/[collection]'>, 'params' | 'searchParams'>) {
  const { collection } = await params;
  return <ListingPage handle={collection} searchParams={searchParams} />;
}

export default function CollectionPage({ params, searchParams }: PageProps<'/shop/[collection]'>) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <CollectionListing params={params} searchParams={searchParams} />
    </Suspense>
  );
}
