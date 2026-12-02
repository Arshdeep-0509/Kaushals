import { describe, expect, it } from 'vitest';

import type { FilterGroup } from '@/lib/listing/filters';
import { decodeCursor, encodeCursor, paginate } from '@/lib/listing/pagination';
import { SORT_KEYS } from '@/lib/listing/sort';
import { parseListingParams, serializeListingState } from '@/lib/listing/url-state';
import type { CollectionResult, ProductCardData } from '@/lib/types';

import { mockCollections } from './collections';
import { mockProvider } from './index';
import { BESTSELLER_RANK, CATALOG_DATE, mockProducts } from './products';

const query = (q: string) => parseListingParams(new URLSearchParams(q));

async function collection(handle: string, q = '', options = {}): Promise<CollectionResult> {
  const result = await mockProvider.getCollection(handle, query(q), options);
  if (!result) throw new Error(`Unknown collection ${handle}`);
  return result;
}

/** Every product in the result, fetched in one page. */
async function all(handle: string, q = '') {
  return (await collection(handle, q, { first: 1000 })).products;
}

function group(result: CollectionResult, id: FilterGroup['id']) {
  const found = result.filterGroups.find((g) => g.id === id);
  if (!found) throw new Error(`No ${id} group`);
  return found;
}

const counts = (g: FilterGroup) =>
  Object.fromEntries([...g.options, ...g.moreOptions].map((o) => [o.value, o.count]));

describe('mock catalogue', () => {
  it('has 48 products: 18 Kurti, 15 Lehenga, 15 Saree', () => {
    expect(mockProducts).toHaveLength(48);
    const ofType = (type: string) => mockProducts.filter((p) => p.productType === type);
    expect(ofType('Kurti')).toHaveLength(18);
    expect(ofType('Lehenga')).toHaveLength(15);
    expect(ofType('Saree')).toHaveLength(15);
  });

  it('has unique handles and a sales rank permutation of 1..48', () => {
    expect(new Set(mockProducts.map((p) => p.handle)).size).toBe(48);
    expect(mockProducts.map((p) => p.salesRank).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 48 }, (_, i) => i + 1),
    );
  });

  it('spreads prices, sale and dates as specified', () => {
    const prices = mockProducts.map((p) => p.variants[0]!.price.amount);
    expect(Math.min(...prices)).toBe(1495);
    expect(Math.max(...prices)).toBe(49995);
    const onSale = mockProducts.filter((p) => p.variants[0]!.compareAtPrice).length;
    expect(onSale / 48).toBeCloseTo(0.4, 1);
    for (const p of mockProducts) {
      const age = (CATALOG_DATE - Date.parse(p.createdAt)) / 86_400_000;
      expect(age).toBeGreaterThan(-1);
      expect(age).toBeLessThan(120);
    }
    expect(mockProducts.some((p) => p.variants.some((v) => !v.available))).toBe(true);
  });

  it('gives every filter option at least one product on /shop', async () => {
    const result = await collection('all');
    for (const g of result.filterGroups) {
      for (const o of [...g.options, ...g.moreOptions]) {
        expect(o.count, `${g.id}=${o.value}`).toBeGreaterThan(0);
      }
    }
    expect(counts(group(result, 'colour'))).toHaveProperty('black');
    expect(Object.keys(counts(group(result, 'fabric')))).toHaveLength(7);
  });
});

describe('collections', () => {
  it('match their rules', async () => {
    const newIn = await all('new-arrivals');
    expect(newIn.length).toBeGreaterThan(0);
    expect(newIn.every((p) => p.badge !== null)).toBe(true);
    const best = await all('bestsellers');
    expect(best).toHaveLength(BESTSELLER_RANK);
    expect((await all('sale')).every((p) => p.compareAtPrice !== null)).toBe(true);
    expect((await all('saree')).every((p) => p.productType === 'Saree')).toBe(true);
    for (const handle of ['everyday', 'festive', 'wedding', 'work', 'kurti-sets', 'co-ords']) {
      expect((await all(handle)).length, handle).toBeGreaterThan(0);
    }
  });

  it('carry a banner, description and parent', () => {
    for (const c of mockCollections) {
      expect(c.banner).toMatchObject({ url: null, label: 'Collection banner · 1440×220' });
      expect(c.description).not.toBe('');
      if (c.handle !== 'all') expect(mockCollections.some((p) => p.handle === c.parent)).toBe(true);
    }
  });

  it('returns null for unknown handles', async () => {
    expect(await mockProvider.getCollection('nope', query(''))).toBeNull();
    expect(await mockProvider.getCollectionNeighbours('nope')).toBeNull();
  });

  it('getCollectionNeighbours returns children and siblings', async () => {
    const kurti = await mockProvider.getCollectionNeighbours('kurti');
    expect(kurti?.parent?.handle).toBe('all');
    expect(kurti?.children.map((c) => c.handle)).toEqual(['kurti-sets', 'co-ords']);
    const sets = await mockProvider.getCollectionNeighbours('kurti-sets');
    expect(sets?.parent?.handle).toBe('kurti');
    expect(sets?.siblings.map((c) => c.handle)).toEqual(['co-ords']);
  });

  it('applies ?sub only for a child collection', async () => {
    const sub = await collection('kurti', 'sub=kurti-sets');
    expect(sub.total).toBe((await all('kurti-sets')).length);
    expect(sub.state.sub).toBe('kurti-sets');
    const ignored = await collection('lehenga', 'sub=kurti-sets');
    expect(ignored.total).toBe(15);
    expect(ignored.state.sub).toBeNull();
  });
});

describe('filter groups', () => {
  const ids = (r: CollectionResult) => r.filterGroups.map((g) => g.id);

  it('follow the Myntra order and context rules', async () => {
    expect(ids(await collection('all'))).toEqual([
      'category',
      'price',
      'colour',
      'size',
      'discount',
      'fabric',
      'occasion',
      'sleeve',
      'fit',
      'neck',
      'workType',
      'sareeLength',
      'blouse',
      'availability',
    ]);
    expect(ids(await collection('kurti'))).not.toContain('category');
    expect(ids(await collection('lehenga'))).not.toContain('fit');
    const saree = ids(await collection('saree'));
    for (const id of ['size', 'sleeve', 'fit', 'neck'] as const) expect(saree).not.toContain(id);
    // Category narrows applicability on /shop.
    expect(ids(await collection('all', 'category=saree'))).not.toContain('size');
  });

  it('drops filters that do not apply to the collection', async () => {
    const result = await collection('saree', 'fit=a-line&size=m');
    expect(result.total).toBe(15);
    expect(result.appliedChips).toEqual([]);
    expect(serializeListingState(result.state)).toBe('');
  });

  it('shows the first 6 options and the rest separately, promoting a selected tail option', async () => {
    const colour = group(await collection('all'), 'colour');
    expect(colour.options).toHaveLength(6);
    expect(colour.moreOptions.length).toBe(3);
    const picked = group(await collection('all', 'colour=black'), 'colour');
    expect(picked.options.map((o) => o.value)).toContain('black');
    expect(picked.moreOptions.map((o) => o.value)).not.toContain('black');
    // Size grids are never collapsed.
    expect(group(await collection('all'), 'size').moreOptions).toEqual([]);
  });

  it('keeps counts for other options in the same group (faceted)', async () => {
    const before = counts(group(await collection('kurti'), 'colour'));
    const after = await collection('kurti', 'colour=ivory');
    expect(counts(group(after, 'colour'))).toEqual(before);
    expect(after.total).toBe(before.ivory);
    const ivory = group(after, 'colour').options.find((o) => o.value === 'ivory');
    expect(ivory).toMatchObject({ selected: true, disabled: false });
  });

  it('narrows the counts of other groups', async () => {
    const kurti = await collection('kurti');
    const ivory = await collection('kurti', 'colour=ivory');
    const fabricBefore = counts(group(kurti, 'fabric'));
    const fabricAfter = counts(group(ivory, 'fabric'));
    const sum = Object.values(fabricAfter).reduce((a, b) => a + b, 0);
    expect(sum).toBe(ivory.total); // one fabric per product
    expect(fabricAfter.cotton).toBeLessThanOrEqual(fabricBefore.cotton!);
  });

  it('each count equals the results for that option with the other groups applied', async () => {
    const result = await collection('all', 'colour=ivory&occasion=festive&instock=1');
    for (const g of result.filterGroups) {
      if (g.type === 'radio' || g.type === 'range' || g.type === 'toggle') continue;
      for (const o of [...g.options, ...g.moreOptions]) {
        const swapped = serializeListingState({
          ...result.state,
          filters: { ...result.state.filters, [g.id]: [o.value] },
        });
        expect(o.count, `${g.id}=${o.value}`).toBe((await collection('all', swapped)).total);
      }
    }
  });

  it('disables zero-count options unless selected', async () => {
    const result = await collection('kurti', 'fabric=velvet');
    const colour = group(result, 'colour');
    const all = [...colour.options, ...colour.moreOptions];
    expect(all.some((o) => o.disabled)).toBe(true);
    for (const o of all) expect(o.disabled).toBe(o.count === 0 && !o.selected);

    const empty = await collection('kurti', 'fabric=velvet&colour=blue');
    expect(empty.total).toBe(0);
    const blue = [...group(empty, 'colour').options, ...group(empty, 'colour').moreOptions].find(
      (o) => o.value === 'blue',
    );
    expect(blue).toMatchObject({ count: 0, selected: true, disabled: false });
  });

  it('counts price presets, discount steps and availability', async () => {
    const result = await collection('all');
    const price = counts(group(result, 'price'));
    expect(Object.values(price).reduce((a, b) => a + b, 0)).toBe(48);
    expect(group(result, 'price').range).toEqual({ min: 1400, max: 50000 });
    const discount = counts(group(result, 'discount'));
    expect(discount['10']).toBe(19);
    expect(discount['10']!).toBeGreaterThanOrEqual(discount['50']!);
    expect(discount['50']).toBeGreaterThan(0);
    const inStock = counts(group(result, 'availability'));
    expect(inStock['1']).toBe(
      48 - mockProducts.filter((p) => p.variants.every((v) => !v.available)).length,
    );
  });

  it('filters by every scalar group', async () => {
    const cards = await all('all', 'price=2000-4000&discount=20&instock=1');
    expect(cards.length).toBeGreaterThan(0);
    for (const c of cards) {
      expect(c.price.amount).toBeGreaterThanOrEqual(2000);
      expect(c.price.amount).toBeLessThanOrEqual(4000);
      expect(c.discountPercent).toBeGreaterThanOrEqual(20);
      expect(c.badge).not.toBe('Sold out');
    }
  });

  it('builds labelled chips for applied filters', async () => {
    const result = await collection('kurti', 'colour=ivory&sleeve=3-4-sleeve&price=-2000');
    expect(result.appliedChips).toEqual([
      { group: 'price', value: '-2000', label: expect.stringContaining('Under') },
      { group: 'colour', value: 'ivory', label: 'Ivory' },
      { group: 'sleeve', value: '3-4-sleeve', label: '3/4 sleeve' },
    ]);
  });
});

describe('sort', () => {
  const amount = (p: ProductCardData) => p.price.amount;
  const rank = new Map(mockProducts.map((p) => [p.handle, p.salesRank]));
  const created = new Map(mockProducts.map((p) => [p.handle, p.createdAt]));
  const isSorted = <T>(list: T[], compare: (a: T, b: T) => number) =>
    list.every((item, i) => i === 0 || compare(list[i - 1]!, item) <= 0);

  it('recommended and bestselling follow sales rank', async () => {
    for (const sort of ['recommended', 'bestselling']) {
      const cards = await all('all', `sort=${sort}`);
      expect(isSorted(cards, (a, b) => rank.get(a.handle)! - rank.get(b.handle)!)).toBe(true);
    }
    expect((await all('all'))[0]!.handle).toBe('kurti-gold-tissue-05');
  });

  it('new sorts by createdAt descending', async () => {
    const cards = await all('all', 'sort=new');
    expect(
      isSorted(cards, (a, b) => created.get(b.handle)!.localeCompare(created.get(a.handle)!)),
    ).toBe(true);
  });

  it('price sorts both ways', async () => {
    expect(isSorted(await all('all', 'sort=price-asc'), (a, b) => amount(a) - amount(b))).toBe(
      true,
    );
    expect(isSorted(await all('all', 'sort=price-desc'), (a, b) => amount(b) - amount(a))).toBe(
      true,
    );
  });

  it('discount sorts by percent off, unsold-on-sale last', async () => {
    const cards = await all('all', 'sort=discount');
    expect(isSorted(cards, (a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0))).toBe(
      true,
    );
    expect(cards[0]!.discountPercent).toBe(50);
  });

  it('every sort is deterministic and keeps the full set', async () => {
    for (const sort of SORT_KEYS) {
      const a = await all('all', `sort=${sort}`);
      const b = await all('all', `sort=${sort}`);
      expect(a.map((p) => p.handle)).toEqual(b.map((p) => p.handle));
      expect(new Set(a.map((p) => p.handle)).size).toBe(48);
    }
  });
});

describe('pagination', () => {
  it('pages 24 at a time with base64 offset cursors', async () => {
    const first = await collection('all');
    expect(first.products).toHaveLength(24);
    expect(first.total).toBe(48);
    expect(first.pageInfo).toEqual({ hasNextPage: true, endCursor: encodeCursor(24) });
    expect(atob(first.pageInfo.endCursor!)).toBe('offset:24');

    const next = await collection('all', '', { after: first.pageInfo.endCursor });
    expect(next.products).toHaveLength(24);
    expect(next.pageInfo.hasNextPage).toBe(false);
    expect(new Set([...first.products, ...next.products].map((p) => p.handle)).size).toBe(48);
  });

  it('?page=N renders pages 1..N for load-more SSR', async () => {
    expect((await collection('all', 'page=2')).products).toHaveLength(48);
    const beyond = await collection('all', 'page=5');
    expect(beyond.products).toHaveLength(48);
    expect(beyond.pageInfo.hasNextPage).toBe(false);
  });

  it('handles exact multiples, empty results and short pages', () => {
    const items = Array.from({ length: 48 }, (_, i) => i);
    expect(paginate(items, { after: encodeCursor(48) })).toEqual({
      items: [],
      pageInfo: { hasNextPage: false, endCursor: null },
    });
    expect(paginate([], {})).toEqual({
      items: [],
      pageInfo: { hasNextPage: false, endCursor: null },
    });
    const short = paginate(items.slice(0, 10), {});
    expect(short.items).toHaveLength(10);
    expect(short.pageInfo.hasNextPage).toBe(false);
    expect(paginate(items, { first: 24, after: encodeCursor(40) }).items).toEqual(items.slice(40));
  });

  it('treats a bad cursor as the start', () => {
    expect(decodeCursor('not-base64!!')).toBeNull();
    expect(decodeCursor(btoa('offset:-3'))).toBeNull();
    expect(decodeCursor(encodeCursor(7))).toBe(7);
    expect(paginate([1, 2, 3], { after: 'garbage', first: 2 }).items).toEqual([1, 2]);
  });
});

describe('collection variants', () => {
  const ids = (r: CollectionResult) => r.filterGroups.map((g) => g.id);
  const defaultSortOf = (handle: string) =>
    mockCollections.find((c) => c.handle === handle)?.listing.defaultSort ?? 'recommended';

  it('use their own default sort, which never reaches the URL', () => {
    expect(defaultSortOf('new-arrivals')).toBe('new');
    expect(defaultSortOf('sale')).toBe('discount');
    expect(defaultSortOf('bestsellers')).toBe('bestselling');
    expect(defaultSortOf('kurti')).toBe('recommended');

    const state = parseListingParams(new URLSearchParams(''), { defaultSort: 'new' });
    expect(state.sort).toBe('new');
    expect(serializeListingState(state, 'new')).toBe('');
    // Picking the global default on New Arrivals must be written, or it would be lost.
    expect(serializeListingState({ ...state, sort: 'recommended' }, 'new')).toBe(
      'sort=recommended',
    );
    const back = parseListingParams(new URLSearchParams('sort=recommended'), {
      defaultSort: 'new',
    });
    expect(back.sort).toBe('recommended');
  });

  it('Sale leads with Discount and knows its deepest discount', async () => {
    const sale = await collection('sale');
    expect(ids(sale)[0]).toBe('discount');
    const deepest = Math.max(...(await all('sale')).map((p) => p.discountPercent ?? 0));
    expect(sale.maxDiscountPercent).toBe(deepest);
    expect(deepest).toBeGreaterThan(0);
  });

  it('occasion collections hide the Occasion group', async () => {
    expect(ids(await collection('festive'))).not.toContain('occasion');
    expect(ids(await collection('kurti'))).toContain('occasion');
  });

  it('New Arrivals badges every in-stock card "New"', async () => {
    const cards = await all('new-arrivals');
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) expect(['New', 'Sold out']).toContain(card.badge);
  });

  it('sarees get Saree length and Blouse included; kurtis do not', async () => {
    const saree = await collection('saree');
    expect(ids(saree)).toEqual(expect.arrayContaining(['sareeLength', 'blouse']));
    expect(Object.keys(counts(group(saree, 'sareeLength')))).toEqual(['5-5-m', '6-3-m']);
    expect(ids(await collection('kurti'))).not.toContain('sareeLength');
  });
});

describe('no matches', () => {
  it('suggests the single removal that brings back the most pieces', async () => {
    const result = await collection('kurti', 'colour=black&fabric=cotton&size=xxl');
    expect(result.total).toBe(0);
    expect(result.suggestion).not.toBeNull();
    const { chip, total } = result.suggestion!;
    // Check the claim against every alternative.
    for (const other of result.appliedChips) {
      const rest = result.appliedChips.filter((c) => c !== other);
      const q = rest
        .map((c) => `${c.group === 'workType' ? 'work' : c.group}=${c.value}`)
        .join('&');
      expect((await collection('kurti', q)).total).toBeLessThanOrEqual(total);
    }
    const without = result.appliedChips.filter(
      (c) => c.group !== chip.group || c.value !== chip.value,
    );
    const q = without.map((c) => `${c.group}=${c.value}`).join('&');
    expect((await collection('kurti', q)).total).toBe(total);
  });

  it('has no suggestion when there are results or no filters', async () => {
    expect((await collection('kurti')).suggestion).toBeNull();
    expect((await collection('kurti', 'colour=ivory')).suggestion).toBeNull();
  });
});
