import { describe, expect, it, vi } from 'vitest';

import { canCheckout, goToCheckout } from './checkout';
import { emptyCart, withTotals } from './math';
import type { Cart, CartLine } from './types';

const SHOPIFY_URL = 'https://kaushals.myshopify.com/cart/c/abc123?key=xyz';

function line(available = true): CartLine {
  return {
    id: 'line:1',
    quantity: 1,
    merchandise: {
      variantId: 'v1',
      productHandle: 'p',
      title: '[Product name]',
      productType: 'Kurti',
      colour: 'Ivory',
      size: 'M',
      image: null,
      price: { amount: 1495, currencyCode: 'INR' },
      compareAtPrice: null,
      quantityAvailable: 5,
      available,
      sizeOptions: [],
    },
  };
}

const cartWith = (...lines: CartLine[]): Cart =>
  withTotals({ ...emptyCart(), checkoutUrl: SHOPIFY_URL, lines });

const navigation = () => ({ push: vi.fn(), assign: vi.fn() });

describe('checkout handoff', () => {
  it('production (USE_MOCK_DATA=false): leaves for Shopify’s checkoutUrl', async () => {
    const navigate = navigation();
    expect(await goToCheckout(cartWith(line()), { preview: false, navigate })).toBe(true);
    expect(navigate.assign).toHaveBeenCalledWith(SHOPIFY_URL);
    expect(navigate.push).not.toHaveBeenCalled();
  });

  it('mock mode: opens the /checkout preview', async () => {
    const navigate = navigation();
    expect(await goToCheckout(cartWith(line()), { preview: true, navigate })).toBe(true);
    expect(navigate.push).toHaveBeenCalledWith('/checkout');
    expect(navigate.assign).not.toHaveBeenCalled();
  });

  it('goes nowhere with an empty bag or a sold-out line', async () => {
    for (const cart of [null, cartWith(), cartWith(line(), line(false))]) {
      const navigate = navigation();
      expect(canCheckout(cart)).toBe(false);
      expect(await goToCheckout(cart, { preview: false, navigate })).toBe(false);
      expect(navigate.assign).not.toHaveBeenCalled();
      expect(navigate.push).not.toHaveBeenCalled();
    }
  });
});
