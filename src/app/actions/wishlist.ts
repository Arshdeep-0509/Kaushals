'use server';

import {
  getCardsByHandles,
  getProduct,
  getRecommendationsFor,
  loadWishlist,
  syncWishlist,
  toCardData,
} from '@/lib/data';
import { getSession } from '@/lib/auth/server';
import { wishlistSchema } from '@/lib/schemas';
import type { ProductCardData, WishlistItem, WishlistProduct } from '@/lib/types';
import { WISHLIST_MAX } from '@/lib/wishlist/store';

const HANDLE = /^[a-z0-9-]{1,120}$/;

/**
 * Cards for the handles a browser has saved, in that order. Untrusted input: keeps only
 * well-formed handles (at most 100); products that no longer exist are skipped.
 */
export async function getWishlistCards(handles: unknown): Promise<ProductCardData[]> {
  const clean = cleanHandles(handles);
  return clean.length ? getCardsByHandles(clean) : [];
}

/** Well-formed, unique handles (at most 100); anything else is dropped. */
function cleanHandles(handles: unknown): string[] {
  if (!Array.isArray(handles)) return [];
  return [
    ...new Set(handles.filter((h): h is string => typeof h === 'string' && HANDLE.test(h))),
  ].slice(0, WISHLIST_MAX);
}

/**
 * The wishlist page's products: each card plus its variants (size picker, saved colour,
 * sold-out and price checks), in the order given. Missing products are skipped.
 */
export async function getWishlistProducts(handles: unknown): Promise<WishlistProduct[]> {
  const products = await Promise.all(cleanHandles(handles).map((h) => getProduct(h)));
  return products.flatMap((product) =>
    product
      ? [
          {
            card: toCardData(product),
            variants: product.variants.map(
              ({
                id,
                size,
                colour,
                available,
                quantityAvailable,
                price,
                compareAtPrice,
                image,
              }) => ({
                id,
                size,
                colour,
                available,
                quantityAvailable,
                price,
                compareAtPrice,
                ...(image && { image }),
              }),
            ),
          },
        ]
      : [],
  );
}

/** "You May Also Like" for the saved handles (8, none of them saved). */
export async function getWishlistRecommendations(handles: unknown): Promise<ProductCardData[]> {
  const clean = cleanHandles(handles);
  return clean.length ? getRecommendationsFor([...clean].sort(), 8) : [];
}

/*
 * The signed-in account's list. The browser decides what to store (lib/wishlist/account-sync);
 * these only ever touch the session's own customer.
 */

/** Null when signed out, or when the account has no list yet. */
export async function loadAccountWishlist(): Promise<WishlistItem[] | null> {
  const session = await getSession();
  return session ? loadWishlist(session.customerId) : null;
}

/** Replaces the account's list. Null when signed out or invalid. */
export async function saveAccountWishlist(items: unknown): Promise<WishlistItem[] | null> {
  const session = await getSession();
  const parsed = wishlistSchema.safeParse(items);
  return session && parsed.success ? syncWishlist(session.customerId, parsed.data) : null;
}
