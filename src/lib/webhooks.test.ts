import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';

import { tagsForTopic, verifyShopifyHmac } from './webhooks';

vi.mock('server-only', () => ({}));

const sign = (body: string, secret: string) =>
  createHmac('sha256', secret).update(body, 'utf8').digest('base64');

describe('Shopify webhooks', () => {
  const body = JSON.stringify({ id: 1, handle: 'kurti-ivory-chanderi-01' });

  it('accepts only a matching HMAC', () => {
    expect(verifyShopifyHmac(body, sign(body, 's3cret'), 's3cret')).toBe(true);
    expect(verifyShopifyHmac(body, sign(body, 'other'), 's3cret')).toBe(false);
    expect(verifyShopifyHmac(`${body} `, sign(body, 's3cret'), 's3cret')).toBe(false);
    expect(verifyShopifyHmac(body, null, 's3cret')).toBe(false);
    expect(verifyShopifyHmac(body, sign(body, ''), '')).toBe(false);
    expect(verifyShopifyHmac(body, 'not base64 at all', 's3cret')).toBe(false);
  });

  it('maps topics to cache tags', () => {
    expect(tagsForTopic('products/update', JSON.parse(body))).toEqual([
      'products',
      'product:kurti-ivory-chanderi-01',
    ]);
    expect(tagsForTopic('collections/update', { handle: 'kurti' })).toEqual([
      'collections',
      'collection:kurti',
    ]);
    expect(tagsForTopic('inventory_levels/update', { inventory_item_id: 4 })).toEqual(['products']);
    expect(tagsForTopic('metaobjects/update', {})).toEqual(['home', 'products']);
    expect(tagsForTopic('orders/create', {})).toEqual([]);
    expect(tagsForTopic(null, null)).toEqual([]);
  });
});
