import type { Metadata } from 'next';
import { Suspense } from 'react';

import { WishlistPage } from '@/components/wishlist/wishlist-page';
import { WishlistSkeleton } from '@/components/wishlist/wishlist-skeleton';
import { getSession } from '@/lib/auth/server';
import { getCollection } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Wishlist',
    description: 'The pieces you have saved.',
    path: ROUTES.wishlist,
    noindex: true,
  });
}

const HANDLE = /^[a-z0-9-]{1,120}$/;

/** ?items=h1,h2 (a shared list): well-formed handles only, at most 100. */
function sharedHandles(raw: string | string[] | undefined): string[] | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined) return null;
  return [...new Set(value.split(',').filter((h) => HANDLE.test(h)))].slice(0, 100);
}

async function WishlistBody({ searchParams }: Pick<PageProps<'/wishlist'>, 'searchParams'>) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const bestsellers = (await getCollection('bestsellers', undefined, { first: 4 }))?.products ?? [];
  return (
    <>
      {/* Reached from Account: the mobile tab bar marks Account as the current section. */}
      {params.from === 'account' ? <span hidden data-tab-active="account" /> : null}
      <WishlistPage
        bestsellers={bestsellers}
        shared={sharedHandles(params.items)}
        signedIn={session !== null}
      />
    </>
  );
}

/** The wishlist (localStorage, rendered on the client) or a shared, read-only list. */
export default function Wishlist({ searchParams }: PageProps<'/wishlist'>) {
  return (
    <Suspense fallback={<WishlistSkeleton />}>
      <WishlistBody searchParams={searchParams} />
    </Suspense>
  );
}
