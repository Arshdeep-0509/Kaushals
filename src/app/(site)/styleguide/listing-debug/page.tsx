import { Suspense } from 'react';
import type { Metadata } from 'next';

import { getCollection, getCollectionNeighbours } from '@/lib/data';
import { parseListingParams, serializeListingState } from '@/lib/listing/url-state';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Styleguide · Listing debug',
    description: 'Raw listing data for a collection.',
    path: `${ROUTES.styleguide}/listing-debug`,
    noindex: true,
  });
}

/*
 * Internal: dumps getCollection() for ?collection=<handle> (default kurti) and the listing
 * params on the URL, e.g. /styleguide/listing-debug?collection=kurti&colour=ivory&sort=price-asc
 */

async function ListingDump({
  searchParams,
}: Pick<PageProps<'/styleguide/listing-debug'>, 'searchParams'>) {
  const params = await searchParams;
  const raw = params.collection;
  const handle = (Array.isArray(raw) ? raw[0] : raw) || 'kurti';
  const state = parseListingParams(params);
  const [result, neighbours] = await Promise.all([
    getCollection(handle, state),
    getCollectionNeighbours(handle),
  ]);

  const summary = {
    handle,
    canonicalQuery: serializeListingState(result?.state ?? state),
    parsedState: state,
    neighbours: neighbours && {
      parent: neighbours.parent?.handle ?? null,
      children: neighbours.children.map((c) => c.handle),
      siblings: neighbours.siblings.map((c) => c.handle),
    },
  };

  return (
    <>
      <pre className="mt-8 overflow-x-auto bg-white p-4 text-small">
        {JSON.stringify(summary, null, 2)}
      </pre>
      <pre className="mt-6 overflow-x-auto bg-white p-4 text-small">
        {result ? JSON.stringify(result, null, 2) : `Unknown collection "${handle}"`}
      </pre>
    </>
  );
}

export default function ListingDebugPage({ searchParams }: PageProps<'/styleguide/listing-debug'>) {
  return (
    <div className="container-site section-y">
      <h1 className="text-h2">Listing debug</h1>
      <p className="mt-3 text-body text-brown-soft">
        getCollection() output for ?collection=… and the current listing params.
      </p>
      <Suspense fallback={<p className="mt-8 text-small">Loading…</p>}>
        <ListingDump searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
