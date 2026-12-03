import { ROUTES } from '@/lib/constants';

import type { Cart } from './types';

/*
 * Checkout handoff. Production: Shopify hosts checkout, so the browser leaves for
 * cart.checkoutUrl. Mock mode (USE_MOCK_DATA): the branded /checkout preview in this app.
 */

export type CheckoutNavigation = {
  /** Client-side navigation within the app (router.push). */
  push: (href: string) => void;
  /** Full page load to another origin (window.location.assign). */
  assign: (url: string) => void;
};

/** Nothing to buy, or a line sold out since it was added: checkout must wait. */
export function canCheckout(cart: Cart | null | undefined): cart is Cart {
  return !!cart && cart.lines.length > 0 && cart.lines.every((l) => l.merchandise.available);
}

/**
 * Sends the shopper to checkout. Returns false (and goes nowhere) when the cart cannot be
 * checked out. `preview` is USE_MOCK_DATA.
 */
export async function goToCheckout(
  cart: Cart | null | undefined,
  { preview, navigate }: { preview: boolean; navigate: CheckoutNavigation },
): Promise<boolean> {
  if (!canCheckout(cart)) return false;
  if (preview) navigate.push(ROUTES.checkout);
  else navigate.assign(cart.checkoutUrl);
  return true;
}
