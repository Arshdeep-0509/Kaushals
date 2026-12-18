import { describe, expect, it } from 'vitest';

import { parseAreas, usesShopify } from './areas';

describe('data areas', () => {
  it('parses a comma list and rejects unknown names', () => {
    expect(parseAreas(undefined)).toBeUndefined();
    expect(parseAreas(' catalog , search ')).toEqual(['catalog', 'search']);
    expect(() => parseAreas('catalog,basket')).toThrow('Unknown SHOPIFY_AREAS: basket');
  });

  it('mock data wins; otherwise Shopify for every area or the listed ones', () => {
    expect(usesShopify('catalog', { USE_MOCK_DATA: true, SHOPIFY_AREAS: ['catalog'] })).toBe(false);
    expect(usesShopify('customer', { USE_MOCK_DATA: false })).toBe(true);
    expect(usesShopify('catalog', { USE_MOCK_DATA: false, SHOPIFY_AREAS: ['catalog'] })).toBe(true);
    expect(usesShopify('search', { USE_MOCK_DATA: false, SHOPIFY_AREAS: ['catalog'] })).toBe(false);
  });
});
