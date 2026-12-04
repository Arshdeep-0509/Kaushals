import { describe, expect, it } from 'vitest';

import { parseListingParams } from '@/lib/listing/url-state';

import { mockProvider } from './index';
import { mockProducts } from './products';

/* searchProducts / predictiveSearch over the mock catalogue (engine: src/lib/search). */

const state = (q = '') => parseListingParams(new URLSearchParams(q));
const search = (query: string, q = '', first = 1000) =>
  mockProvider.searchProducts(query, state(q), { first });
const types = (cards: { productType: string }[]) => [...new Set(cards.map((c) => c.productType))];

const count = (type: string) => mockProducts.filter((p) => p.productType === type).length;

describe('searchProducts', () => {
  it('finds every lehenga for "lehnga" and every kurti for "kurtis"', async () => {
    const lehnga = await search('lehnga');
    expect(lehnga.matchCount).toBe(count('Lehenga'));
    expect(types(lehnga.products)).toEqual(['Lehenga']);
    expect((await search('kurtis')).total).toBe(count('Kurti'));
    expect((await search('saris')).total).toBe(count('Saree'));
  });

  it('ranks type matches first, best sellers first among equals', async () => {
    const { products } = await search('kurti');
    const kurtis = products.filter((p) => p.productType === 'Kurti');
    // Every kurti comes before anything matched only by a tag.
    expect(products.slice(0, kurtis.length)).toEqual(kurtis);
    const ranks = kurtis.map((p) => mockProducts.find((m) => m.handle === p.handle)!.salesRank);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  it('runs the listing engine on the matches: Category group, filters, sort, pages', async () => {
    const result = await search('silk', '', 4);
    expect(result.filterGroups.map((g) => g.id)).toContain('category');
    expect(result.products).toHaveLength(4);
    expect(result.pageInfo.hasNextPage).toBe(true);

    const sarees = await search('silk', 'category=saree');
    expect(types(sarees.products)).toEqual(['Saree']);
    expect(sarees.matchCount).toBe(result.matchCount);
    expect(sarees.appliedChips.map((c) => c.label)).toEqual(['Saree']);

    const cheap = await search('silk', 'sort=price-asc');
    const prices = cheap.products.map((p) => p.price.amount);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('tells "no results" from "filters hide everything"', async () => {
    const none = await search('zzzz');
    expect(none).toMatchObject({ matchCount: 0, total: 0, products: [] });

    const hidden = await search('velvet', 'colour=blue');
    expect(hidden.matchCount).toBeGreaterThan(0);
    expect(hidden.total).toBe(0);
  });
});

describe('predictiveSearch', () => {
  it('returns up to 4 completions, 3 collections and 6 products', async () => {
    const result = await mockProvider.predictiveSearch('kurti');
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.suggestions.length).toBeLessThanOrEqual(4);
    expect(result.suggestions[0]).toBe('kurti sets');
    expect(result.collections.map((c) => c.handle).slice(0, 2)).toEqual(['kurti', 'kurti-sets']);
    expect(result.collections.length).toBeLessThanOrEqual(3);
    expect(result.products).toHaveLength(6);
    expect(types(result.products)).toEqual(['Kurti']);
  });

  it('handles synonyms and misses', async () => {
    const lehnga = await mockProvider.predictiveSearch('lehnga');
    expect(lehnga.collections[0]?.handle).toBe('lehenga');
    expect(types(lehnga.products)).toEqual(['Lehenga']);
    expect(lehnga.suggestions.every((s) => s.includes('lehenga'))).toBe(true);

    const none = await mockProvider.predictiveSearch('zzzz');
    expect(none).toMatchObject({ suggestions: [], collections: [], products: [] });
  });
});
