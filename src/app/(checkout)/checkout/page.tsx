import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { CheckoutPreview } from '@/components/checkout/checkout-preview';
import { CheckoutSkeleton } from '@/components/checkout/checkout-skeleton';
import { canCheckout } from '@/lib/cart/checkout';
import { priceCart, readStoredCart } from '@/lib/cart/server';
import { ROUTES } from '@/lib/constants';
import { env } from '@/lib/env';
import { buildMetadata } from '@/lib/seo';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Checkout',
    description: 'Delivery and payment for your order.',
    path: ROUTES.checkout,
    noindex: true,
  });
}

/** Reads the cart (per request). An empty or blocked bag goes back to /cart. */
async function CheckoutRoute() {
  const { cart } = await priceCart(await readStoredCart());
  if (!canCheckout(cart)) redirect(ROUTES.cart);
  return <CheckoutPreview initialCart={cart} />;
}

/**
 * Checkout PREVIEW: only while USE_MOCK_DATA=true. In production the Checkout buttons send
 * shoppers to Shopify's cart.checkoutUrl and this route does not exist (404).
 */
export default function CheckoutPage() {
  if (!env.USE_MOCK_DATA) notFound();
  return (
    <Suspense fallback={<CheckoutSkeleton />}>
      <CheckoutRoute />
    </Suspense>
  );
}
