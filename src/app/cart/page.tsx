import { Suspense } from 'react';
import type { Metadata } from 'next';

import { CartPage } from '@/components/cart/cart-page';
import { CartSkeleton } from '@/components/cart/cart-skeleton';
import { OwnMobileHeader } from '@/components/layout/own-mobile-header';
import { priceCart, readStoredCart } from '@/lib/cart/server';
import { getCollection } from '@/lib/data';
import { createListingState } from '@/lib/listing/state';

export const metadata: Metadata = {
  title: 'Your Bag',
  robots: { index: false, follow: true },
};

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
