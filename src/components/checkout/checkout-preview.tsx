'use client';

import * as React from 'react';

import { useCart } from '@/components/cart/cart-provider';
import type { Cart } from '@/lib/cart/types';

import { CheckoutForm } from './checkout-form';
import { OrderSummaryPanel, OrderSummaryToggle } from './order-summary-panel';

/**
 * Checkout PREVIEW (USE_MOCK_DATA only), styled like Shopify's branded checkout.
 * lg: form (flex 999) beside a sand order summary (1 1 360px) in a 1200px frame.
 * Below lg: a single 600px column under a collapsible "order summary" bar.
 */
export function CheckoutPreview({ initialCart }: { initialCart: Cart }) {
  const { cart: live, seed } = useCart();
  React.useEffect(() => seed(initialCart), [seed, initialCart]);
  const cart = live && live.lines.length ? live : initialCart;

  return (
    <>
      <OrderSummaryToggle cart={cart} />
      <div className="mx-auto max-w-[600px] lg:flex lg:max-w-[1200px] lg:items-stretch">
        <div className="min-w-0 px-5 pt-6 pb-10 md:px-0 md:pt-8 md:pb-16 lg:flex-[999_1_520px] lg:px-12 lg:pt-10 lg:pb-16">
          <h1 className="sr-only">Checkout</h1>
          <CheckoutForm cart={cart} email={initialCart.buyerIdentity?.email} />
        </div>
        <aside
          aria-label="Order summary"
          className="hidden bg-sand p-10 lg:block lg:flex-[1_1_360px] lg:border-l lg:border-handle"
        >
          <div className="sticky top-10">
            <OrderSummaryPanel cart={cart} />
          </div>
        </aside>
      </div>
    </>
  );
}
