'use client';

import * as React from 'react';

import { useCart } from '@/components/cart/cart-provider';
import type { CartLine } from '@/lib/cart/types';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

/**
 * "Move to wishlist" for a bag line: saves the product (with its colour and variant), then
 * removes the line. Resolves to an undo function (puts the line back and the wishlist as it
 * was), or null when the bag could not be changed (the wishlist is reverted then).
 */
export function useMoveToWishlist() {
  const cart = useCart();
  const wishlist = useWishlist();

  return React.useCallback(
    async (line: CartLine): Promise<(() => void) | null> => {
      const { variantId, ...preview } = line.merchandise;
      const handle = line.merchandise.productHandle;
      const before = wishlist.items.find((item) => item.handle === handle) ?? null;

      wishlist.add(handle, {
        variantId,
        colour: line.merchandise.colour,
        price: line.merchandise.price.amount,
        available: line.merchandise.available,
      });
      const result = await cart.removeLine(line.id);
      const revert = () => {
        if (before) wishlist.restore(before);
        else wishlist.remove(handle);
      };
      if (!result?.ok) {
        revert();
        return null;
      }
      return () => {
        revert();
        void cart.addToCart(variantId, line.quantity, preview);
      };
    },
    [cart, wishlist],
  );
}
