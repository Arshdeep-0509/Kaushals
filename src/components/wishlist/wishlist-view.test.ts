import { describe, expect, it } from 'vitest';

import type { WishlistProduct } from '@/lib/types';
import type { WishlistItem } from '@/lib/wishlist/store';

import { sortRows, viewOf } from './wishlist-view';

const inr = (amount: number) => ({ amount, currencyCode: 'INR' as const });
const variant = (colour: string, size: string, price: number, available = true) => ({
  id: `${colour}-${size}`,
  size,
  colour,
  available,
  quantityAvailable: available ? 3 : 0,
  price: inr(price),
  compareAtPrice: null,
});
const product = (handle: string, variants: WishlistProduct['variants']): WishlistProduct => ({
  card: {
    handle,
    title: handle,
    productType: 'Kurti',
    swatches: [{ name: variants[0]!.colour, hex: '#fff' }],
    price: variants[0]!.price,
    compareAtPrice: null,
    discountPercent: null,
    badge: null,
    images: [],
    sizes: [],
  },
  variants,
});
const item = (extra: Partial<WishlistItem> = {}): WishlistItem => ({
  handle: 'a',
  addedAt: '2026-12-01T10:00:00.000Z',
  ...extra,
});

describe('viewOf', () => {
  const two = product('a', [variant('Ivory', 'S', 2000), variant('Gold', 'M', 3000)]);

  it('shows the saved colour and its price; a saved size moves directly', () => {
    const view = viewOf(item({ variantId: 'Gold-M' }), two);
    expect(view).toMatchObject({ colour: 'Gold', price: inr(3000), soldOut: false });
    expect(view.direct?.id).toBe('Gold-M');
    expect(viewOf(item({ colour: 'Gold' }), two).direct).toBeNull();
  });

  it('flags a price drop only when cheaper than when saved', () => {
    expect(viewOf(item({ priceAtAdd: 2500 }), two).priceDrop).toBe(true);
    expect(viewOf(item({ priceAtAdd: 2000 }), two).priceDrop).toBe(false);
    expect(viewOf(item(), two).priceDrop).toBe(false);
  });

  it('flags back in stock and sold out', () => {
    expect(viewOf(item({ availableAtAdd: false }), two).backInStock).toBe(true);
    const gone = product('a', [variant('Ivory', 'S', 2000, false)]);
    const view = viewOf(item({ availableAtAdd: false, variantId: 'Ivory-S' }), gone);
    expect(view).toMatchObject({ soldOut: true, backInStock: false, direct: null });
  });
});

describe('sortRows', () => {
  const row = (
    handle: string,
    price: number,
    available: boolean,
    saved?: Partial<WishlistItem>,
  ) => {
    const p = product(handle, [variant('Ivory', 'S', price, available)]);
    const i = item({ handle, ...saved });
    return { item: i, product: p, view: viewOf(i, p) };
  };
  const rows = [
    row('sold-out', 100, false),
    row('plain', 300, true),
    row('back', 200, true, { availableAtAdd: false }),
  ];
  const order = (sort: Parameters<typeof sortRows>[1]) =>
    sortRows(rows, sort).map((r) => r.product.card.handle);

  it('sorts by each option', () => {
    expect(order('recent')).toEqual(['sold-out', 'plain', 'back']);
    expect(order('price-asc')).toEqual(['sold-out', 'back', 'plain']);
    expect(order('price-desc')).toEqual(['plain', 'back', 'sold-out']);
    expect(order('back-in-stock')).toEqual(['back', 'plain', 'sold-out']);
  });
});
