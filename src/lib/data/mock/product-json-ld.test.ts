import { describe, expect, it } from 'vitest';

import { productJsonLd } from '@/lib/product-json-ld';

import { mockProducts } from './products';

describe('productJsonLd', () => {
  const product = mockProducts.find((p) => p.handle === 'kurti-ivory-chanderi-01')!;
  const ld = productJsonLd(product, 'https://example.com/') as unknown as Record<string, unknown>;
  const offers = ld.offers as Record<string, string>[];

  it('describes the product with brand and canonical URL', () => {
    expect(ld['@context']).toBe('https://schema.org');
    expect(ld['@type']).toBe('Product');
    expect(ld.name).toBe(product.title);
    expect(ld.brand).toEqual({ '@type': 'Brand', name: "Kaushal's" });
    expect(ld.url).toBe('https://example.com/products/kurti-ivory-chanderi-01');
    expect(ld.sku).toBe(product.variants[0]?.sku);
    // Placeholder photos have no URL, so no image property yet.
    expect(ld).not.toHaveProperty('image');
    expect(ld).not.toHaveProperty('aggregateRating');
  });

  it('has one offer per variant with price, currency, availability and a variant URL', () => {
    expect(offers).toHaveLength(product.variants.length);
    const soldOut = product.variants.findIndex((v) => !v.available);
    expect(offers[soldOut]?.availability).toBe('https://schema.org/OutOfStock');
    const first = offers[0]!;
    expect(first.priceCurrency).toBe('INR');
    expect(first.price).toBe(product.variants[0]!.price.amount.toFixed(2));
    expect(first.url).toMatch(/\?colour=ivory&size=(xs|s|m|l|xl|xxl)$/);
  });
});
