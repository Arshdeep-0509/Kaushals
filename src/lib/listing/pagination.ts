import type { PageInfo } from '@/lib/types';

/*
 * Offset pagination dressed as Shopify cursors. A cursor is base64("offset:<n>"), opaque to
 * callers, so swapping to real Storefront cursors changes nothing outside the provider.
 *
 * Two ways in:
 * - `after` (client "load more"): the next `first` products after the cursor.
 * - `page` (server render of ?page=N): products 1..N*first, so a refreshed or shared
 *   "load more" URL shows everything the visitor had loaded.
 */

export const PAGE_SIZE = 24;

export function encodeCursor(offset: number): string {
  return btoa(`offset:${offset}`);
}

/** Offset from a cursor, or null if the cursor is not one of ours. */
export function decodeCursor(cursor: string): number | null {
  try {
    const match = /^offset:(\d{1,6})$/.exec(atob(cursor));
    return match ? Number(match[1]) : null;
  } catch {
    return null;
  }
}

export type PaginateOptions = {
  first?: number;
  after?: string;
  page?: number;
};

export function paginate<T>(
  items: readonly T[],
  { first = PAGE_SIZE, after, page = 1 }: PaginateOptions = {},
): { items: T[]; pageInfo: PageInfo } {
  const size = Math.max(1, Math.floor(first));
  const offset = after !== undefined ? (decodeCursor(after) ?? 0) : 0;
  const end =
    after !== undefined
      ? Math.min(items.length, offset + size)
      : Math.min(items.length, Math.max(1, Math.floor(page)) * size);
  const slice = items.slice(offset, end);

  return {
    items: slice,
    pageInfo: {
      hasNextPage: end < items.length,
      endCursor: slice.length ? encodeCursor(end) : null,
    },
  };
}
