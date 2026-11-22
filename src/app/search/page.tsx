import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { searchProducts } from '@/lib/data';

export const metadata: Metadata = { title: 'Search' };

async function SearchResults({ searchParams }: Pick<PageProps<'/search'>, 'searchParams'>) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? '';
  if (!query) return <p className="mt-4 text-body text-brown-soft">Enter a search term.</p>;

  const results = await searchProducts(query);
  return (
    <p className="mt-4 text-body text-brown-soft">
      {results.length} results for &ldquo;{query}&rdquo;
    </p>
  );
}

export default function SearchPage({ searchParams }: PageProps<'/search'>) {
  return (
    <main className="container-site section-y">
      <h1 className="text-h1">Search</h1>
      <Suspense fallback={<Skeleton className="mt-4 h-6 w-48" />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
