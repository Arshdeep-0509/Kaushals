'use client';

import * as React from 'react';

import {
  addToCart as addToCartAction,
  applyDiscountCode as applyDiscountCodeAction,
  getCart,
  removeDiscountCode as removeDiscountCodeAction,
  removeLine as removeLineAction,
  updateLine as updateLineAction,
  updateNote as updateNoteAction,
} from '@/app/actions/cart';
import { notify } from '@/components/ui/notify';
import { useMounted } from '@/hooks/use-mounted';
import { clampQuantity, emptyCart, withTotals } from '@/lib/cart/math';
import type { Cart, CartActionResult, CartLinePreview } from '@/lib/cart/types';

/*
 * Client cart: the server's cart (from the cart server actions) plus optimistic changes.
 * The cart is not read in the root layout: that would make every page dynamic. Instead the
 * readable count cookie gives badges their number at once, and the full cart is fetched
 * after hydration when that count says there is anything in it.
 */

const COUNT_COOKIE = 'kaushals_cart_count';

type Optimistic =
  | { type: 'add'; variantId: string; quantity: number; preview?: CartLinePreview }
  | { type: 'update'; lineId: string; quantity: number }
  | { type: 'remove'; lineId: string };

function applyChange(base: Cart | null, change: Optimistic): Cart {
  const cart = base ?? emptyCart();
  switch (change.type) {
    case 'add': {
      const existing = cart.lines.find((l) => l.merchandise.variantId === change.variantId);
      if (existing) {
        const quantity = clampQuantity(
          existing.quantity + change.quantity,
          existing.merchandise.quantityAvailable,
        );
        return withTotals({
          ...cart,
          lines: cart.lines.map((l) => (l === existing ? { ...l, quantity } : l)),
        });
      }
      if (!change.preview) return cart;
      const line = {
        id: `line:${change.variantId}`,
        quantity: clampQuantity(change.quantity, change.preview.quantityAvailable),
        merchandise: { ...change.preview, variantId: change.variantId },
      };
      return withTotals({ ...cart, lines: [...cart.lines, line] });
    }
    case 'update':
      return withTotals({
        ...cart,
        lines: cart.lines.map((l) =>
          l.id === change.lineId
            ? { ...l, quantity: clampQuantity(change.quantity, l.merchandise.quantityAvailable) }
            : l,
        ),
      });
    case 'remove':
      return withTotals({ ...cart, lines: cart.lines.filter((l) => l.id !== change.lineId) });
  }
}

function readCountCookie(): number {
  const match = document.cookie.match(new RegExp(`(?:^|; )${COUNT_COOKIE}=(\\d+)`));
  return match ? Number(match[1]) : 0;
}

const noSubscribe = () => () => {};

type CartContextValue = {
  /** The cart with pending changes applied; null until fetched (or when there is none). */
  cart: Cart | null;
  /** Total units, available before the cart is fetched (from the count cookie). */
  count: number;
  /** A change is in flight. */
  isUpdating: boolean;
  /** Bumps on every change the shopper makes (badges animate on it, not on load). */
  changeId: number;
  addToCart: (
    variantId: string,
    quantity?: number,
    preview?: CartLinePreview,
  ) => Promise<CartActionResult | null>;
  updateLine: (lineId: string, quantity: number) => Promise<CartActionResult | null>;
  removeLine: (lineId: string) => Promise<CartActionResult | null>;
  applyDiscountCode: (code: string) => Promise<CartActionResult | null>;
  removeDiscountCode: (code: string) => Promise<CartActionResult | null>;
  updateNote: (note: string) => Promise<CartActionResult | null>;
};

const CartContext = React.createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = React.useState<Cart | null>(null);
  const [optimistic, applyOptimistic] = React.useOptimistic(cart, applyChange);
  const [isUpdating, startTransition] = React.useTransition();
  const [changeId, setChangeId] = React.useState(0);
  // Re-read on every render; the server rewrites it after each change.
  const cookieCount = React.useSyncExternalStore(noSubscribe, readCountCookie, () => 0);

  React.useEffect(() => {
    if (readCountCookie() === 0) return;
    let live = true;
    void getCart().then((loaded) => {
      if (live) setCart(loaded);
    });
    return () => {
      live = false;
    };
  }, []);

  const run = React.useCallback(
    (change: Optimistic | null, call: () => Promise<CartActionResult>) =>
      new Promise<CartActionResult | null>((resolve) => {
        setChangeId((n) => n + 1);
        startTransition(async () => {
          if (change) applyOptimistic(change);
          try {
            const result = await call();
            startTransition(() => setCart(result.cart));
            if (!result.ok) notify(result.error);
            resolve(result);
          } catch {
            // The optimistic change rolls back when the transition ends.
            notify('We could not update your bag. Please try again.');
            resolve(null);
          }
        });
      }),
    [applyOptimistic],
  );

  const value = React.useMemo<CartContextValue>(
    () => ({
      cart: optimistic,
      count: optimistic?.totalQuantity ?? cookieCount,
      isUpdating,
      changeId,
      addToCart: (variantId, quantity = 1, preview) =>
        run({ type: 'add', variantId, quantity, preview }, () =>
          addToCartAction(variantId, quantity),
        ),
      updateLine: (lineId, quantity) =>
        run({ type: 'update', lineId, quantity }, () => updateLineAction(lineId, quantity)),
      removeLine: (lineId) => run({ type: 'remove', lineId }, () => removeLineAction(lineId)),
      applyDiscountCode: (code) => run(null, () => applyDiscountCodeAction(code)),
      removeDiscountCode: (code) => run(null, () => removeDiscountCodeAction(code)),
      updateNote: (note) => run(null, () => updateNoteAction(note)),
    }),
    [optimistic, cookieCount, isUpdating, changeId, run],
  );

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): CartContextValue {
  const context = React.use(CartContext);
  if (!context) throw new Error('useCart must be used inside <CartProvider>');
  return context;
}

/**
 * Item count for badges and labels: 0 during a component's own hydration pass (as the
 * server rendered it), then the real count. Chrome inside <Suspense> can hydrate late.
 */
export function useCartCount(): number {
  const { count } = useCart();
  return useMounted() ? count : 0;
}
