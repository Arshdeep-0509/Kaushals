'use server';

import { getCardsByHandles, loadWishlist, syncWishlist } from '@/lib/data';
import { wishlistSchema } from '@/lib/schemas';
import type { ProductCardData, WishlistItem } from '@/lib/types';
import { mergeWishlists, WISHLIST_MAX } from '@/lib/wishlist/store';

const HANDLE = /^[a-z0-9-]{1,120}$/;

/**
 * Cards for the handles a browser has saved, in that order. Untrusted input: keeps only
 * well-formed handles (at most 100); products that no longer exist are skipped.
 */
export async function getWishlistCards(handles: unknown): Promise<ProductCardData[]> {
  if (!Array.isArray(handles)) return [];
  const clean = [
    ...new Set(handles.filter((h): h is string => typeof h === 'string' && HANDLE.test(h))),
  ].slice(0, WISHLIST_MAX);
  return clean.length ? getCardsByHandles(clean) : [];
}

/**
 * Sign-in merge (Prompt 24 calls this once a customer signs in): the union of this device's
 * list and the account's list, newest addedAt winning, stored back to the account. Returns
 * the merged list for the browser to keep, or null for invalid input.
 *
 * TODO(shopify): read and write the customer metafield custom.wishlist (see provider.ts),
 * and check the customer session here before touching the account.
 */
export async function mergeAccountWishlist(local: unknown): Promise<WishlistItem[] | null> {
  const parsed = wishlistSchema.safeParse(local);
  if (!parsed.success) return null;
  const merged = mergeWishlists(parsed.data, await loadWishlist());
  return syncWishlist(merged);
}

/** Saves the browser's list to the signed-in account after a change. Null for bad input. */
export async function saveAccountWishlist(items: unknown): Promise<WishlistItem[] | null> {
  const parsed = wishlistSchema.safeParse(items);
  return parsed.success ? syncWishlist(parsed.data) : null;
}
