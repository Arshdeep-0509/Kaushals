import { Suspense } from 'react';
import { notFound } from 'next/navigation';

import { Skeleton } from '@/components/ui/skeleton';
import { getCollection, getCollections } from '@/lib/data';

export async function generateStaticParams() {
  const collections = await getCollections();
  return collections
    .filter((c) => c.handle !== 'all') // /shop renders the "all" collection
    .map((c) => ({ collection: c.handle }));
}

async function CollectionStub({ params }: Pick<PageProps<'/shop/[collection]'>, 'params'>) {
  const { collection: handle } = await params;
  const result = await getCollection(handle);
  if (!result) notFound();

  return (
    <>
      <h1 className="text-h1">{result.collection.title}</h1>
      <p className="mt-4 text-body text-brown-soft">{result.collection.productCount} products</p>
    </>
  );
}

export default function CollectionPage({ params }: PageProps<'/shop/[collection]'>) {
  return (
    <main className="container-site section-y">
      <Suspense fallback={<Skeleton className="h-11 w-56" />}>
        <CollectionStub params={params} />
      </Suspense>
    </main>
  );
}
