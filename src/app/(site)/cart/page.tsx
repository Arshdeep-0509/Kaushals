import { Suspense } from 'react';
import type { Metadata } from 'next';

import { CartPage } from '@/components/cart/cart-page';
import { CartSkeleton } from '@/components/cart/cart-skeleton';
import { OwnMobileHeader } from '@/components/layout/own-mobile-header';
import { priceCart, readStoredCart } from '@/lib/cart/server';
import { getCollection } from '@/lib/data';
import { createListingState } from '@/lib/listing/state';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Your Bag',
    description: 'The pieces in your bag.',
    path: ROUTES.cart,
    noindex: true,
  });
}

/** Reads the cart cookie (per request) and the bestsellers for suggestions / empty state. */
async function CartRoute() {
  const [{ cart }, bestsellers] = await Promise.all([
    readStoredCart().then(priceCart),
    getCollection('bestsellers', createListingState({ sort: 'bestselling' })),
  ]);
  return <CartPage initialCart={cart} recommendations={bestsellers?.products.slice(0, 8) ?? []} />;
}

export default function Page() {
  return (
    <>
      <OwnMobileHeader />
      <Suspense fallback={<CartSkeleton />}>
        <CartRoute />
      </Suspense>
    </>
  );
}
