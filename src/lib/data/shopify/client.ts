import 'server-only';

import type { DataProvider } from '../provider';

/*
 * Shopify Storefront API provider. Stub until the store is connected: set
 * USE_MOCK_DATA=false plus SHOPIFY_STORE_DOMAIN and SHOPIFY_STOREFRONT_ACCESS_TOKEN,
 * then implement each method with a GraphQL query from ./queries and map the
 * response to our types (src/lib/types.ts) using toCardData for cards.
 */

function notConfigured(): never {
  throw new Error('Shopify not configured');
}

export const shopifyProvider: DataProvider = {
  getHomeContent: async () => notConfigured(),
  getCollections: async () => notConfigured(),
  getCollection: async () => notConfigured(),
  getCollectionNeighbours: async () => notConfigured(),
  getProduct: async () => notConfigured(),
  getProductHandles: async () => notConfigured(),
  getSizeChart: async () => notConfigured(),
  getPage: async () => notConfigured(),
  getCardsByHandles: async () => notConfigured(),
  getVariants: async () => notConfigured(),
  searchProducts: async () => notConfigured(),
  predictiveSearch: async () => notConfigured(),
  getRecommendationsFor: async () => notConfigured(),
  // TODO(shopify): Customer Account API (see provider.ts).
  getCustomer: async () => notConfigured(),
  updateCustomer: async () => notConfigured(),
  createAddress: async () => notConfigured(),
  updateAddress: async () => notConfigured(),
  deleteAddress: async () => notConfigured(),
  setDefaultAddress: async () => notConfigured(),
  getOrders: async () => notConfigured(),
  getOrder: async () => notConfigured(),
  // TODO(shopify): customer metafield custom.wishlist (see provider.ts).
  loadWishlist: async () => notConfigured(),
  syncWishlist: async () => notConfigured(),
};
