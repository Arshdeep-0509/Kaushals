import { describe, expect, it } from 'vitest';

import {
  addItem,
  hasItem,
  mergeWishlists,
  parseWishlist,
  removeItem,
  replayChanges,
  restoreItem,
  toggleItem,
  WISHLIST_MAX,
  type WishlistItem,
} from './store';

const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 10, minute));
const item = (handle: string, minute: number, extra: Partial<WishlistItem> = {}): WishlistItem => ({
  handle,
  addedAt: at(minute).toISOString(),
  ...extra,
});
const handles = (items: WishlistItem[]) => items.map((i) => i.handle);

describe('toggle', () => {
  it('adds when missing and removes when saved', () => {
    const first = toggleItem([], 'kurti-a', { colour: 'Ivory' }, at(1));
    expect(first.saved).toBe(true);
    expect(first.items).toEqual([item('kurti-a', 1, { colour: 'Ivory' })]);

    const second = toggleItem(first.items, 'kurti-a');
    expect(second.saved).toBe(false);
    expect(second.items).toEqual([]);
  });

  it('keeps the newest first and one entry per product', () => {
    let items = addItem([], 'kurti-a', {}, at(1));
    items = addItem(items, 'saree-b', {}, at(2));
    expect(handles(items)).toEqual(['saree-b', 'kurti-a']);

    // Saving again moves it to the front with the new colour.
    items = addItem(items, 'kurti-a', { colour: 'Gold' }, at(3));
    expect(handles(items)).toEqual(['kurti-a', 'saree-b']);
    expect(items[0]?.colour).toBe('Gold');
    expect(hasItem(items, 'saree-b')).toBe(true);
    expect(hasItem(removeItem(items, 'saree-b'), 'saree-b')).toBe(false);
  });

  it('Undo restores an item to its original place', () => {
    const items = [item('c', 3), item('b', 2), item('a', 1)];
    const without = removeItem(items, 'b');
    expect(restoreItem(without, items[1]!)).toEqual(items);
  });
});

describe('max size', () => {
  it(`keeps the newest ${WISHLIST_MAX}, dropping the oldest`, () => {
    let items: WishlistItem[] = [];
    for (let i = 0; i < WISHLIST_MAX + 5; i++) {
      items = addItem(items, `product-${i}`, {}, new Date(at(0).getTime() + i * 1000));
    }
    expect(items).toHaveLength(WISHLIST_MAX);
    expect(items[0]?.handle).toBe(`product-${WISHLIST_MAX + 4}`);
    expect(hasItem(items, 'product-4')).toBe(false);
    expect(hasItem(items, 'product-5')).toBe(true);
  });
});

describe('parse', () => {
  it('reads stored JSON, dropping junk and duplicates', () => {
    const raw = JSON.stringify([
      item('kurti-a', 1),
      { handle: 'Bad Handle!', addedAt: at(2).toISOString() },
      { handle: 'no-date' },
      item('kurti-a', 0),
      item('saree-b', 5, { variantId: 'v1' }),
      42,
    ]);
    expect(parseWishlist(raw)).toEqual([
      item('saree-b', 5, { variantId: 'v1' }),
      item('kurti-a', 1),
    ]);
    expect(parseWishlist('not json')).toEqual([]);
    expect(parseWishlist('{"a":1}')).toEqual([]);
    expect(parseWishlist(null)).toEqual([]);
  });
});

describe('replayChanges', () => {
  it('replays local saves and removals on the account list', () => {
    const before = [item('b', 2), item('a', 1)];
    const account = [item('c', 5), item('b', 2), item('a', 1)]; // c: saved on another device
    expect(handles(replayChanges(before, removeItem(before, 'b'), account))).toEqual(['c', 'a']);
    expect(handles(replayChanges(before, addItem(before, 'd', {}, at(9)), account))).toEqual([
      'd',
      'c',
      'b',
      'a',
    ]);
    expect(replayChanges(before, before, account)).toEqual(account);
  });
});

describe('merge on sign-in', () => {
  it('is the union of both lists, newest addedAt winning for shared products', () => {
    const local = [item('kurti-a', 9, { colour: 'Gold' }), item('saree-b', 2)];
    const remote = [item('lehenga-c', 5), item('kurti-a', 1, { colour: 'Ivory' })];
    const merged = mergeWishlists(local, remote);
    expect(handles(merged)).toEqual(['kurti-a', 'lehenga-c', 'saree-b']);
    // kurti-a: the local entry is newer, so its colour wins.
    expect(merged[0]).toEqual(item('kurti-a', 9, { colour: 'Gold' }));

    // The other way round: the remote entry is newer.
    const reversed = mergeWishlists([item('kurti-a', 1)], [item('kurti-a', 7, { colour: 'Blue' })]);
    expect(reversed).toEqual([item('kurti-a', 7, { colour: 'Blue' })]);
  });

  it('stays within the max', () => {
    const many = (prefix: string, offset: number) =>
      Array.from({ length: 80 }, (_, i) => item(`${prefix}-${i}`, offset + (i % 50)));
    expect(mergeWishlists(many('a', 0), many('b', 1))).toHaveLength(WISHLIST_MAX);
  });
});
