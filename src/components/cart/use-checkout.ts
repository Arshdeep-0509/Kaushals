'use client';

import { useRouter } from 'next/navigation';

import { canCheckout, goToCheckout } from '@/lib/cart/checkout';
import type { Cart } from '@/lib/cart/types';

import { useCart } from './cart-provider';
import { commerce, itemsFromLines, track } from '@/lib/analytics';

/** Checkout button behaviour: disabled state and the handoff (preview or Shopify). */
export function useCheckout(cart: Cart | null | undefined) {
  const router = useRouter();
  const { checkoutPreview } = useCart();
  return {
    disabled: !canCheckout(cart),
    go: () => {
      if (cart && canCheckout(cart)) {
        track('begin_checkout', commerce(itemsFromLines(cart.lines)));
      }
      return goToCheckout(cart, {
        preview: checkoutPreview,
        navigate: { push: router.push, assign: (url) => window.location.assign(url) },
      });
    },
  };
}
