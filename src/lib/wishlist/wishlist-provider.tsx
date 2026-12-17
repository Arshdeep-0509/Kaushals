'use client';

import * as React from 'react';

import { mergeAccountWishlist } from '@/app/actions/wishlist';
import { useCart } from '@/components/cart/cart-provider';
import { useMounted } from '@/hooks/use-mounted';
import type { CartLinePreview } from '@/lib/cart/types';

import {
  addItem,
  hasItem,
  parseWishlist,
  removeItem,
  restoreItem,
  toggleItem,
  WISHLIST_KEY,
  type WishlistItem,
  type WishlistOptions,
} from './store';

/* ------------------------------------------------------------- localStorage store */

const CHANGE_EVENT = 'kaushals:wishlist-change';
const EMPTY: WishlistItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: WishlistItem[] = EMPTY;

function read(): WishlistItem[] {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(WISHLIST_KEY);
  } catch {
    return EMPTY;
  }
  // useSyncExternalStore needs a stable snapshot: re-parse only when the string changes.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = parseWishlist(raw);
  }
  return cachedItems;
}

function write(items: WishlistItem[]) {
  try {
    window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
  } catch {
    // Storage blocked or full: keep the list for this page view at least.
    cachedRaw = JSON.stringify(items);
    cachedItems = items;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Same-tab changes, plus other tabs through the storage event (cross-tab sync). */
function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === WISHLIST_KEY || event.key === null) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** The server never knows the list: render unfilled hearts and a zero count there. */
const serverSnapshot = () => EMPTY;

/* ------------------------------------------------------------------- Context */

type WishlistContextValue = {
  /** Newest first. Empty on the server and during hydration. */
  items: WishlistItem[];
  count: number;
  has: (handle: string) => boolean;
  /** Saves or unsaves; returns true when the product is saved afterwards. */
  toggle: (handle: string, options?: WishlistOptions) => boolean;
  add: (handle: string, options?: WishlistOptions) => void;
  /** Returns the removed item (for Undo), or null when it was not saved. */
  remove: (handle: string) => WishlistItem | null;
  /** Puts a removed item back exactly where it was (Undo). */
  restore: (item: WishlistItem) => void;
  clear: () => void;
  /** Adds the variant to the bag, then removes the product from the wishlist. */
  moveToBag: (handle: string, variantId: string, preview?: CartLinePreview) => Promise<boolean>;
  /**
   * Sign-in merge (Prompt 24): union of this device's list and the account's, newest
   * addedAt winning; the result is saved to both.
   */
  mergeWithAccount: () => Promise<void>;
};

const WishlistContext = React.createContext<WishlistContextValue | null>(null);

/**
 * Wishlist for the whole app, persisted to localStorage "kaushals:wishlist" (max 100,
 * newest first) and synced across tabs. Mount inside CartProvider (moveToBag).
 *
 * TODO(account): once a customer is signed in (Prompt 24), call mergeWithAccount() on
 * sign-in and saveAccountWishlist(items) after each change (Shopify: custom.wishlist).
 */
export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const items = React.useSyncExternalStore(subscribe, read, serverSnapshot);
  // A ref, so a cart change does not re-render every heart on the page.
  const { addToCart } = useCart();
  const addToCartRef = React.useRef(addToCart);
  React.useEffect(() => {
    addToCartRef.current = addToCart;
  }, [addToCart]);

  const value = React.useMemo<WishlistContextValue>(() => {
    // Always change the latest stored list, not a render's snapshot (rapid taps, other tabs).
    const update = (change: (current: WishlistItem[]) => WishlistItem[]) => write(change(read()));

    return {
      items,
      count: items.length,
      has: (handle) => hasItem(items, handle),
      toggle: (handle, options) => {
        const result = toggleItem(read(), handle, options);
        write(result.items);
        return result.saved;
      },
      add: (handle, options) => update((current) => addItem(current, handle, options)),
      remove: (handle) => {
        const removed = read().find((item) => item.handle === handle) ?? null;
        if (removed) update((current) => removeItem(current, handle));
        return removed;
      },
      restore: (item) => update((current) => restoreItem(current, item)),
      clear: () => write([]),
      moveToBag: async (handle, variantId, preview) => {
        const result = await addToCartRef.current(variantId, 1, preview);
        if (!result?.ok) return false;
        update((current) => removeItem(current, handle));
        return true;
      },
      mergeWithAccount: async () => {
        const merged = await mergeAccountWishlist(read());
        if (merged) write(merged);
      },
    };
  }, [items]);

  return <WishlistContext value={value}>{children}</WishlistContext>;
}

/**
 * The wishlist. Empty during a component's own hydration pass (as the server rendered it),
 * then the real list: components inside <Suspense> can hydrate after the provider has
 * already read localStorage, so the provider's empty server snapshot alone is not enough.
 */
export function useWishlist(): WishlistContextValue {
  const value = React.use(WishlistContext);
  if (!value) throw new Error('useWishlist must be used inside <WishlistProvider>');
  const mounted = useMounted();
  return React.useMemo(
    () => (mounted ? value : { ...value, items: EMPTY, count: 0, has: () => false }),
    [mounted, value],
  );
}
