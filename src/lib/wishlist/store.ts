/*
 * Wishlist store logic. Pure and client-safe: the provider persists the list to
 * localStorage, the server validates it with its own schema (lib/schemas.ts).
 *
 * The list is always newest first (by addedAt) with one entry per product handle.
 */

export type WishlistItem = {
  handle: string;
  /** The variant the shopper was looking at (colour + size), when known. */
  variantId?: string;
  /** The colour the shopper saved, when known. */
  colour?: string;
  /** Price (whole rupees) when saved: a lower price now shows "Price drop". */
  priceAtAdd?: number;
  /** False when it was sold out when saved: available now shows "Back in stock". */
  availableAtAdd?: boolean;
  /** ISO timestamp. */
  addedAt: string;
};

export type WishlistOptions = {
  variantId?: string;
  colour?: string;
  price?: number;
  available?: boolean;
};

export const WISHLIST_KEY = 'kaushals:wishlist';
export const WISHLIST_MAX = 100;

const HANDLE = /^[a-z0-9][a-z0-9-]{0,99}$/;

/** Newest first; keeps the first entry per handle and at most WISHLIST_MAX items. */
function normalise(items: readonly WishlistItem[]): WishlistItem[] {
  const seen = new Set<string>();
  return [...items]
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
    .filter((item) => (seen.has(item.handle) ? false : (seen.add(item.handle), true)))
    .slice(0, WISHLIST_MAX);
}

function isItem(value: unknown): value is WishlistItem {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.handle === 'string' &&
    HANDLE.test(v.handle) &&
    typeof v.addedAt === 'string' &&
    !Number.isNaN(Date.parse(v.addedAt)) &&
    (v.variantId === undefined || typeof v.variantId === 'string') &&
    (v.colour === undefined || typeof v.colour === 'string') &&
    (v.priceAtAdd === undefined || (typeof v.priceAtAdd === 'number' && v.priceAtAdd >= 0)) &&
    (v.availableAtAdd === undefined || typeof v.availableAtAdd === 'boolean')
  );
}

/** Parses stored JSON. Junk entries are dropped; anything unreadable is an empty list. */
export function parseWishlist(raw: string | null): WishlistItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return normalise(
      parsed
        .filter(isItem)
        .map(({ handle, variantId, colour, priceAtAdd, availableAtAdd, addedAt }) => ({
          handle,
          addedAt,
          ...(variantId && { variantId }),
          ...(colour && { colour }),
          ...(priceAtAdd !== undefined && { priceAtAdd }),
          ...(availableAtAdd !== undefined && { availableAtAdd }),
        })),
    );
  } catch {
    return [];
  }
}

export const hasItem = (items: readonly WishlistItem[], handle: string) =>
  items.some((item) => item.handle === handle);

/** Saves (or re-saves, moving it to the front with the new options) a product. */
export function addItem(
  items: readonly WishlistItem[],
  handle: string,
  options: WishlistOptions = {},
  now: Date = new Date(),
): WishlistItem[] {
  const item: WishlistItem = {
    handle,
    addedAt: now.toISOString(),
    ...(options.variantId && { variantId: options.variantId }),
    ...(options.colour && { colour: options.colour }),
    ...(options.price !== undefined && { priceAtAdd: options.price }),
    ...(options.available !== undefined && { availableAtAdd: options.available }),
  };
  // The newest MAX: saving the 101st drops the oldest.
  return normalise([item, ...items.filter((i) => i.handle !== handle)]);
}

export function removeItem(items: readonly WishlistItem[], handle: string): WishlistItem[] {
  return items.filter((item) => item.handle !== handle);
}

/** Puts back an item exactly as it was (Undo), in its original place by addedAt. */
export function restoreItem(items: readonly WishlistItem[], item: WishlistItem): WishlistItem[] {
  return normalise([item, ...items.filter((i) => i.handle !== item.handle)]);
}

/** Adds when missing, removes when saved. Returns the new list and whether it is saved now. */
export function toggleItem(
  items: readonly WishlistItem[],
  handle: string,
  options: WishlistOptions = {},
  now: Date = new Date(),
): { items: WishlistItem[]; saved: boolean } {
  return hasItem(items, handle)
    ? { items: removeItem(items, handle), saved: false }
    : { items: addItem(items, handle, options, now), saved: true };
}

/**
 * Sign-in merge: the union of this device's list and the account's list. When both hold
 * the same product, the entry with the newest addedAt wins (its colour/variant too).
 */
export function mergeWishlists(
  local: readonly WishlistItem[],
  remote: readonly WishlistItem[],
): WishlistItem[] {
  return normalise([...local, ...remote]);
}

/**
 * Replays what changed between `before` and `after` on top of another list: pieces saved
 * here are added to it, pieces removed here are taken out of it. Used when the account's
 * list arrives after the shopper has already changed the local copy.
 */
export function replayChanges(
  before: readonly WishlistItem[],
  after: readonly WishlistItem[],
  onto: readonly WishlistItem[],
): WishlistItem[] {
  const added = after.filter(
    (item) => !before.some((b) => b.handle === item.handle && b.addedAt === item.addedAt),
  );
  const removed = new Set(
    before.filter((item) => !hasItem(after, item.handle)).map((item) => item.handle),
  );
  return normalise([...added, ...onto.filter((item) => !removed.has(item.handle))]);
}
