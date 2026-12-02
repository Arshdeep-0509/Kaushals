/*
 * Recently viewed products, newest first, in localStorage (client only). The product page
 * records each visit; the "Recently viewed" rail reads the list.
 */

export const RECENTLY_VIEWED_KEY = 'kaushals:recently-viewed';
export const RECENTLY_VIEWED_MAX = 12;

/** Handles, newest first. Empty when storage is unavailable or holds junk. */
export function readRecentlyViewed(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(RECENTLY_VIEWED_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((h): h is string => typeof h === 'string') : [];
  } catch {
    return [];
  }
}

/** Moves `handle` to the front (no duplicates) and keeps the newest 12. */
export function recordRecentlyViewed(handle: string): string[] {
  const next = [handle, ...readRecentlyViewed().filter((h) => h !== handle)].slice(
    0,
    RECENTLY_VIEWED_MAX,
  );
  try {
    window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the rail just stays empty.
  }
  return next;
}
