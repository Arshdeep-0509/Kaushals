import 'server-only';

import { cache } from 'react';
import { cacheLife, cacheTag } from 'next/cache';

import type {
  AddressInput,
  Customer,
  Order,
  OrdersPage,
  OrdersQuery,
  ProfileInput,
} from '@/lib/account/types';
import { getSession } from '@/lib/auth/server';
import type { Session } from '@/lib/auth/types';
import { readLastOrder } from '@/lib/cart/order';
import { env } from '@/lib/env';
import { DEFAULT_LISTING_STATE } from '@/lib/listing/state';
import type { Page } from '@/lib/pages/types';
import type {
  Collection,
  CollectionNeighbours,
  CollectionPageOptions,
  CollectionResult,
  HomeContent,
  ListingState,
  PredictiveSearchResult,
  ProductCardData,
  ProductDetail,
  ProductType,
  SearchResult,
  SizeChart,
  WishlistItem,
  VariantLookup,
} from '@/lib/types';

import { usesShopify, type DataArea } from './areas';
import { mockProvider } from './mock';
import type { AccountContext, DataProvider } from './provider';
import { shopifyProvider } from './shopify/client';

/*
 * The data layer's public API — the ONLY module pages and components import data from.
 * It picks the source (mock or Shopify) from USE_MOCK_DATA and caches every call with
 * `use cache`, tagged so the Shopify webhook (/api/revalidate) can expire them by tag.
 */

export { toCardData, discountPercent } from './mappers';

/** Cache tags. `products` covers anything that shows product data. */
export const CACHE_TAGS = {
  products: 'products',
  collections: 'collections',
  home: 'home',
  page: (handle: string) => `page:${handle}`,
  product: (handle: string) => `product:${handle}`,
  collection: (handle: string) => `collection:${handle}`,
} as const;

/** Mock or Shopify for one data area (USE_MOCK_DATA, SHOPIFY_AREAS: lib/data/areas.ts). */
function provider(area: DataArea): DataProvider {
  return usesShopify(area, env) ? shopifyProvider : mockProvider;
}

export async function getHomeContent(): Promise<HomeContent> {
  'use cache';
  cacheLife('catalog');
  cacheTag(CACHE_TAGS.home, CACHE_TAGS.products, CACHE_TAGS.collections);
  return provider('content').getHomeContent();
}

export async function getCollections(): Promise<Collection[]> {
  'use cache';
  cacheLife('catalog');
  cacheTag(CACHE_TAGS.collections);
  return provider('catalog').getCollections();
}

/**
 * A listing page: the collection, one page of cards, faceted filter groups, applied chips
 * and pageInfo. `state` comes from parseListingParams(searchParams) (see
 * '@/lib/listing/url-state'); the cache key is the state, so canonical states share entries.
 * Pass `options.after` to fetch the next page for "load more".
 * Returns null for an unknown handle (call notFound()).
 */
export async function getCollection(
  handle: string,
  state: ListingState = DEFAULT_LISTING_STATE,
  options: CollectionPageOptions = {},
): Promise<CollectionResult | null> {
  'use cache';
  cacheLife('catalog');
  cacheTag(CACHE_TAGS.collection(handle), CACHE_TAGS.collections, CACHE_TAGS.products);
  return provider('catalog').getCollection(handle, state, options);
}

/** Parent, children and siblings of a collection, for sub-category chips and breadcrumbs. */
export async function getCollectionNeighbours(
  handle: string,
): Promise<CollectionNeighbours | null> {
  'use cache';
  cacheLife('catalog');
  cacheTag(CACHE_TAGS.collections);
  return provider('catalog').getCollectionNeighbours(handle);
}

/**
 * Full product for the product page, with its breadcrumbs and recommendation handles.
 * Null for an unknown handle (call notFound()).
 */
export async function getProduct(handle: string): Promise<ProductDetail | null> {
  'use cache';
  cacheLife('catalog');
  cacheTag(CACHE_TAGS.product(handle), CACHE_TAGS.products);
  return provider('catalog').getProduct(handle);
}

/** Body-measurement chart for a product type (size guide). Null when there is none. */
export async function getSizeChart(productType: ProductType): Promise<SizeChart | null> {
  'use cache';
  cacheLife('catalog');
  cacheTag(CACHE_TAGS.products);
  return provider('catalog').getSizeChart(productType);
}

/** A content page (about, policies, FAQ, size guide). Null for an unknown handle. */
export async function getPage(handle: string): Promise<Page | null> {
  'use cache';
  cacheLife('catalog');
  cacheTag(CACHE_TAGS.page(handle));
  return provider('content').getPage(handle);
}

/**
 * Product cards for a list of handles (recommendations, recently viewed), in the order
 * given; unknown handles are skipped. Shopify: nodes(ids:) or a products(query:) search.
 */
export async function getCardsByHandles(handles: string[]): Promise<ProductCardData[]> {
  'use cache';
  cacheLife('catalog');
  cacheTag(CACHE_TAGS.products);
  return provider('catalog').getCardsByHandles(handles);
}

/**
 * Variants by id for cart pricing (the cart never trusts client prices). Cached like the
 * catalogue; the cart itself is per-request. Shopify: nodes(ids:) on ProductVariant.
 */
export async function getVariants(ids: string[]): Promise<VariantLookup[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.products);
  return provider('catalog').getVariants(ids);
}

/** Handles to prerender with generateStaticParams. */
export async function getProductHandles(): Promise<string[]> {
  'use cache';
  cacheLife('catalog');
  cacheTag(CACHE_TAGS.products);
  return provider('catalog').getProductHandles();
}

/** Longest query we search for; longer input is cut (it is user input in the URL). */
export const SEARCH_MAX_LENGTH = 100;

const cleanQuery = (query: string) => query.trim().slice(0, SEARCH_MAX_LENGTH);

/**
 * The /search listing: products matching `query` (synonyms, plurals; best match first),
 * then filters, sort and pages exactly like getCollection. `state` comes from
 * parseListingParams(searchParams); `matchCount` tells "no results" from "filters hide all".
 */
export async function searchProducts(
  query: string,
  state: ListingState = DEFAULT_LISTING_STATE,
  options: CollectionPageOptions = {},
): Promise<SearchResult> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.products, CACHE_TAGS.collections);
  return provider('search').searchProducts(cleanQuery(query), state, options);
}

/** As-you-type results for the search overlay: completions, collections, products. */
export async function predictiveSearch(query: string): Promise<PredictiveSearchResult> {
  'use cache';
  cacheLife('minutes');
  cacheTag(CACHE_TAGS.products, CACHE_TAGS.collections);
  return provider('search').predictiveSearch(cleanQuery(query));
}

/** "You May Also Like" under the wishlist (types and occasions of the saved pieces). */
export async function getRecommendationsFor(
  handles: string[],
  limit = 8,
): Promise<ProductCardData[]> {
  'use cache';
  cacheLife('catalog');
  cacheTag(CACHE_TAGS.products);
  return provider('catalog').getRecommendationsFor(handles, limit);
}

/*
 * The signed-in customer's account. These read the session cookie, so they are never cached
 * across requests (React's cache() only shares one render's reads): call them inside
 * <Suspense> or from a server action. Signed out, they return null.
 */

const accountContext = cache(async (): Promise<AccountContext | null> => {
  const session = await getSession();
  return session ? { session, lastOrder: env.USE_MOCK_DATA ? await readLastOrder() : null } : null;
});

/** Name, contact details, addresses and preferences. */
export const getCustomer = cache(async (): Promise<Customer | null> => {
  const context = await accountContext();
  return context ? provider('customer').getCustomer(context) : null;
});

/** The customer behind a session that is only just starting (sign-in). */
export async function customerForSignIn(session: Session): Promise<Customer | null> {
  return provider('customer').getCustomer({ session, lastOrder: null });
}

/*
 * Account changes, for server actions (which validate the input first). Each acts on the
 * session's own customer and returns the customer afterwards; null when signed out or when
 * the address is not theirs.
 */

export async function updateCustomer(input: ProfileInput): Promise<Customer | null> {
  const context = await accountContext();
  return context ? provider('customer').updateCustomer(context, input) : null;
}

export async function createAddress(
  input: AddressInput,
  makeDefault: boolean,
): Promise<Customer | null> {
  const context = await accountContext();
  return context ? provider('customer').createAddress(context, input, makeDefault) : null;
}

export async function updateAddress(
  id: string,
  input: AddressInput,
  makeDefault: boolean,
): Promise<Customer | null> {
  const context = await accountContext();
  return context ? provider('customer').updateAddress(context, id, input, makeDefault) : null;
}

export async function deleteAddress(id: string): Promise<Customer | null> {
  const context = await accountContext();
  return context ? provider('customer').deleteAddress(context, id) : null;
}

export async function setDefaultAddress(id: string): Promise<Customer | null> {
  const context = await accountContext();
  return context ? provider('customer').setDefaultAddress(context, id) : null;
}

/** The customer's orders, newest first, 10 at a time. */
export async function getOrders(query: OrdersQuery = {}): Promise<OrdersPage | null> {
  const context = await accountContext();
  return context ? provider('customer').getOrders(context, query) : null;
}

/** One order; also null when it belongs to somebody else. */
export async function getOrder(id: string): Promise<Order | null> {
  const context = await accountContext();
  return context ? provider('customer').getOrder(context, id) : null;
}

/*
 * Account wishlist. Per customer, so never cached. Called from server actions only once a
 * customer is signed in; the browser's list lives in localStorage until then.
 */

/** The signed-in customer's saved wishlist. Shopify: customer metafield custom.wishlist. */
export async function loadWishlist(customerId: string): Promise<WishlistItem[] | null> {
  return provider('wishlist').loadWishlist(customerId);
}

/** Stores the signed-in customer's wishlist (after the sign-in merge, then on each change). */
export async function syncWishlist(
  customerId: string,
  items: WishlistItem[],
): Promise<WishlistItem[]> {
  return provider('wishlist').syncWishlist(customerId, items);
}
