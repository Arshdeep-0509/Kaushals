import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';

/*
 * Shopify webhooks -> cache tags (app/api/revalidate). Pure helpers, unit-tested; the route
 * handler reads the raw body and headers and calls revalidateTag for each tag.
 *
 * Subscribe in Shopify admin (Settings -> Notifications -> Webhooks, JSON, latest API
 * version) to: products/create, products/update, products/delete, collections/create,
 * collections/update, collections/delete, inventory_levels/update, metaobjects/update.
 */

const TAGS = {
  products: 'products',
  collections: 'collections',
  home: 'home',
  product: (handle: string) => `product:${handle}`,
  collection: (handle: string) => `collection:${handle}`,
};

/** X-Shopify-Hmac-Sha256: base64 HMAC-SHA256 of the raw body with the app's secret. */
export function verifyShopifyHmac(rawBody: string, header: string | null, secret: string): boolean {
  if (!header || !secret) return false;
  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest();
  let given: Buffer;
  try {
    given = Buffer.from(header, 'base64');
  } catch {
    return false;
  }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** The cache tags a webhook topic (X-Shopify-Topic) expires. Unknown topics: none. */
export function tagsForTopic(topic: string | null, payload: unknown): string[] {
  const handle =
    typeof payload === 'object' && payload !== null && 'handle' in payload
      ? String((payload as { handle: unknown }).handle)
      : null;
  switch (topic) {
    case 'products/create':
    case 'products/update':
    case 'products/delete':
      // `products` also covers collections, search and home rails (they show product data).
      return [TAGS.products, ...(handle ? [TAGS.product(handle)] : [])];
    case 'collections/create':
    case 'collections/update':
    case 'collections/delete':
      return [TAGS.collections, ...(handle ? [TAGS.collection(handle)] : [])];
    case 'inventory_levels/update':
      // Carries an inventory item id, not a handle: availability shows on every product view.
      return [TAGS.products];
    case 'metaobjects/update':
    case 'metaobjects/create':
    case 'metaobjects/delete':
      // Home sections, swatches and size charts live in metaobjects.
      return [TAGS.home, TAGS.products];
    default:
      return [];
  }
}
