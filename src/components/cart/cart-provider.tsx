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
import { blockedOffline } from '@/lib/online';
import { commerce, itemFromMerchandise, track } from '@/lib/analytics';

/*
 * Client cart: the server's cart (from the cart server actions) plus optimistic changes.
 * The cart is not read in the root layout: that would make every page dynamic. Instead the
 * readable count cookie gives badges their number at once, and the full cart is fetched
 * after hydration when that count says there is anything in it.
 */

const COUNT_COOKIE = 'kaushals_cart_count';

type Optimistic =
  | { type: 'add'; variantId: string; quantity: number; preview?: CartLinePreview }
  | { type: 'update'; lineId: string; quantity: number; variantId?: string }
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
        merchandise: {
          ...change.preview,
          variantId: change.variantId,
          available: true,
          sizeOptions: change.preview.sizeOptions ?? [],
        },
      };
      return withTotals({ ...cart, lines: [...cart.lines, line] });
    }
    case 'update':
      return withTotals({
        ...cart,
        lines: cart.lines.map((l) => {
          if (l.id !== change.lineId) return l;
          const swap = change.variantId
            ? l.merchandise.sizeOptions.find((o) => o.variantId === change.variantId)
            : undefined;
          // A size swap shows the new size at once; the server confirms stock and price.
          const merchandise = swap
            ? { ...l.merchandise, variantId: swap.variantId, size: swap.size }
            : l.merchandise;
          return {
            ...l,
            merchandise,
            quantity: clampQuantity(change.quantity, merchandise.quantityAvailable),
          };
        }),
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
  /** Quantity change, or with variantId a swap to another size of the same piece. */
  updateLine: (
    lineId: string,
    quantity: number,
    variantId?: string,
  ) => Promise<CartActionResult | null>;
  removeLine: (lineId: string) => Promise<CartActionResult | null>;
  applyDiscountCode: (code: string) => Promise<CartActionResult | null>;
  removeDiscountCode: (code: string) => Promise<CartActionResult | null>;
  updateNote: (note: string) => Promise<CartActionResult | null>;
  /** Hands over a cart the server already read (the /cart page), unless one is loaded. */
  seed: (cart: Cart) => void;
  /** After an order: the bag is empty (the server already cleared it). */
  reset: () => void;
  /** Mock mode: Checkout opens /checkout; otherwise Shopify's checkoutUrl. */
  checkoutPreview: boolean;
};

const CartContext = React.createContext<CartContextValue | null>(null);

export function CartProvider({
  children,
  checkoutPreview = false,
}: {
  children: React.ReactNode;
  checkoutPreview?: boolean;
}) {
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

  // Cart actions run one at a time. Each reads the cart cookie and writes it back, so two in
  // flight together would both start from the old cart and the last write would drop the
  // other's change (e.g. a quantity change wiping a just-applied code).
  const queue = React.useRef<Promise<unknown>>(Promise.resolve());

  const run = React.useCallback(
    (change: Optimistic | null, call: () => Promise<CartActionResult>) => {
      // Offline: say so and change nothing (no optimistic update to roll back).
      if (blockedOffline('bag')) return Promise.resolve(null);
      return new Promise<CartActionResult | null>((resolve) => {
        setChangeId((n) => n + 1);
        startTransition(async () => {
          if (change) applyOptimistic(change);
          try {
            const queued = queue.current.then(call, call);
            queue.current = queued.catch(() => undefined);
            const result = await queued;
            startTransition(() => setCart(result.cart));
            if (!result.ok) notify(result.error);
            resolve(result);
          } catch {
            // The optimistic change rolls back when the transition ends.
            notify('We could not update your bag. Please try again.');
            resolve(null);
          }
        });
      });
    },
    [applyOptimistic],
  );

  // Stable, so effects that call it run once.
  const seed = React.useCallback((server: Cart) => setCart((loaded) => loaded ?? server), []);

  const value = React.useMemo<CartContextValue>(
    () => ({
      cart: optimistic,
      count: optimistic?.totalQuantity ?? cookieCount,
      isUpdating,
      changeId,
      addToCart: async (variantId, quantity = 1, preview) => {
        const result = await run({ type: 'add', variantId, quantity, preview }, () =>
          addToCartAction(variantId, quantity),
        );
        const merchandise =
          preview ??
          result?.cart.lines.find((l) => l.merchandise.variantId === variantId)?.merchandise;
        if (result?.ok && merchandise) {
          track('add_to_cart', commerce([itemFromMerchandise(merchandise, quantity)]));
        }
        return result;
      },
      updateLine: async (lineId, quantity, variantId) => {
        const before = optimistic?.lines.find((l) => l.id === lineId);
        const result = await run({ type: 'update', lineId, quantity, variantId }, () =>
          updateLineAction(lineId, quantity, variantId),
        );
        // Quantity steps count as adds / removes; a size change is neither.
        const delta = before ? quantity - before.quantity : 0;
        if (
          result?.ok &&
          before &&
          delta !== 0 &&
          (!variantId || variantId === before.merchandise.variantId)
        ) {
          track(
            delta > 0 ? 'add_to_cart' : 'remove_from_cart',
            commerce([itemFromMerchandise(before.merchandise, Math.abs(delta))]),
          );
        }
        return result;
      },
      removeLine: async (lineId) => {
        const before = optimistic?.lines.find((l) => l.id === lineId);
        const result = await run({ type: 'remove', lineId }, () => removeLineAction(lineId));
        if (result?.ok && before) {
          track(
            'remove_from_cart',
            commerce([itemFromMerchandise(before.merchandise, before.quantity)]),
          );
        }
        return result;
      },
      applyDiscountCode: (code) => run(null, () => applyDiscountCodeAction(code)),
      removeDiscountCode: (code) => run(null, () => removeDiscountCodeAction(code)),
      updateNote: (note) => run(null, () => updateNoteAction(note)),
      seed,
      reset: () => setCart(emptyCart()),
      checkoutPreview,
    }),
    [optimistic, cookieCount, isUpdating, changeId, run, seed, checkoutPreview],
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
