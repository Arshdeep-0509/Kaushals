/*
 * Data areas, so the Shopify integration can go live one area at a time
 * (docs/SHOPIFY_INTEGRATION_PLAN.md). With USE_MOCK_DATA=false every area reads Shopify,
 * unless SHOPIFY_AREAS lists a subset: the others keep the mock source.
 *
 *   USE_MOCK_DATA=false SHOPIFY_AREAS=catalog,search   -> catalogue and search from Shopify
 */

/**
 * catalog, search, content, customer and wishlist are DataProvider methods (lib/data);
 * cart (lib/cart/server.ts -> Storefront Cart API) and auth (lib/auth -> Customer Account
 * API sign-in) check usesShopify themselves when they are integrated.
 */
export const DATA_AREAS = [
  'catalog',
  'search',
  'content',
  'customer',
  'wishlist',
  'cart',
  'auth',
] as const;
export type DataArea = (typeof DATA_AREAS)[number];

/** "catalog, search" -> ['catalog', 'search']; unknown names are an error. */
export function parseAreas(value: string | undefined): DataArea[] | undefined {
  if (!value) return undefined;
  const names = value
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  const unknown = names.filter((name) => !(DATA_AREAS as readonly string[]).includes(name));
  if (unknown.length) throw new Error(`Unknown SHOPIFY_AREAS: ${unknown.join(', ')}`);
  return names as DataArea[];
}

export function usesShopify(
  area: DataArea,
  config: { USE_MOCK_DATA: boolean; SHOPIFY_AREAS?: DataArea[] },
): boolean {
  if (config.USE_MOCK_DATA) return false;
  return config.SHOPIFY_AREAS ? config.SHOPIFY_AREAS.includes(area) : true;
}
