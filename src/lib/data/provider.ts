import type {
  AddressInput,
  Customer,
  Order,
  OrdersPage,
  OrdersQuery,
  ProfileInput,
} from '@/lib/account/types';
import type { Session } from '@/lib/auth/types';
import type { MockOrder } from '@/lib/cart/types';
import type { Page } from '@/lib/pages/types';
import type {
  Collection,
  CollectionNeighbours,
  CollectionPageOptions,
  CollectionResult,
  HomeContent,
  ListingState,
  ProductCardData,
  ProductDetail,
  PredictiveSearchResult,
  ProductType,
  SearchResult,
  SizeChart,
  WishlistItem,
  VariantLookup,
} from '@/lib/types';

/** Whose account, for the customer queries. */
export type AccountContext = {
  session: Session;
  /** Mock only: the checkout preview's last order, kept in a cookie. Shopify ignores it. */
  lastOrder: MockOrder | null;
};

/**
 * The contract every data source implements (mock/ now, shopify/ later).
 * Pages never see this: they call the functions exported from '@/lib/data'.
 */
export type DataProvider = {
  getHomeContent(): Promise<HomeContent>;
  getCollections(): Promise<Collection[]>;
  /** Null when the handle does not exist. */
  getCollection(
    handle: string,
    state: ListingState,
    options?: CollectionPageOptions,
  ): Promise<CollectionResult | null>;
  /** Null when the handle does not exist. */
  getCollectionNeighbours(handle: string): Promise<CollectionNeighbours | null>;
  getProduct(handle: string): Promise<ProductDetail | null>;
  getProductHandles(): Promise<string[]>;
  getSizeChart(productType: ProductType): Promise<SizeChart | null>;
  /**
   * A content page; null for an unknown handle. Shopify: page(handle:) { title body seo
   * updatedAt }, plus a custom.blocks metafield of metaobjects for the richer blocks.
   */
  getPage(handle: string): Promise<Page | null>;
  /** Cards for the given handles, in that order; unknown handles are skipped. */
  getCardsByHandles(handles: string[]): Promise<ProductCardData[]>;
  /** Variants by id with their product's handle, title and type; unknown ids are skipped. */
  getVariants(ids: string[]): Promise<VariantLookup[]>;
  /** The /search listing: matches for `query`, then filters, sort and pages like a collection. */
  searchProducts(
    query: string,
    state: ListingState,
    options?: CollectionPageOptions,
  ): Promise<SearchResult>;
  /** As-you-type results for the search overlay. */
  predictiveSearch(query: string): Promise<PredictiveSearchResult>;
  /**
   * Pieces for "You May Also Like" under the wishlist: same types and occasions as the
   * saved handles, best sellers first, never one of them. Shopify: productRecommendations
   * (intent: RELATED) for the newest few saved products, merged and de-duplicated.
   */
  getRecommendationsFor(handles: string[], limit: number): Promise<ProductCardData[]>;
  getCustomer(context: AccountContext): Promise<Customer | null>;
  /** Account changes return the customer afterwards; null when the address does not exist. */
  updateCustomer(context: AccountContext, input: ProfileInput): Promise<Customer>;
  createAddress(
    context: AccountContext,
    input: AddressInput,
    makeDefault: boolean,
  ): Promise<Customer>;
  updateAddress(
    context: AccountContext,
    id: string,
    input: AddressInput,
    makeDefault: boolean,
  ): Promise<Customer | null>;
  deleteAddress(context: AccountContext, id: string): Promise<Customer | null>;
  setDefaultAddress(context: AccountContext, id: string): Promise<Customer | null>;
  /** Newest first. */
  getOrders(context: AccountContext, query: OrdersQuery): Promise<OrdersPage>;
  /** Null when it does not exist or is not this customer's. */
  getOrder(context: AccountContext, id: string): Promise<Order | null>;
  /** The signed-in customer's saved wishlist; null when none was ever saved. */
  loadWishlist(customerId: string): Promise<WishlistItem[] | null>;
  /** Replaces the signed-in customer's saved wishlist; returns what was stored. */
  syncWishlist(customerId: string, items: WishlistItem[]): Promise<WishlistItem[]>;
};

export { PAGE_SIZE as DEFAULT_PAGE_SIZE } from '@/lib/listing/pagination';

/*
 * getCollection -> Shopify Storefront API
 *
 *   query Collection($handle: String!, $filters: [ProductFilter!], $sortKey: ProductCollectionSortKeys,
 *                    $reverse: Boolean, $first: Int, $after: String) {
 *     collection(handle: $handle) {
 *       title description image { ... } metafield(namespace: "custom", key: "parent") { value }
 *       products(filters: $filters, sortKey: $sortKey, reverse: $reverse, first: $first, after: $after) {
 *         filters { id label type values { id label count input swatch { color } } }
 *         pageInfo { hasNextPage endCursor }
 *         nodes { ...ProductCard }
 *       }
 *     }
 *   }
 *
 * ListingState -> ProductFilter[] (values in a group are separate filters, which Shopify ORs;
 * different groups are ANDed):
 *
 *   category  -> { productType: "Kurti" }                          (/shop and search only)
 *   colour    -> { variantOption: { name: "Colour", value: "Ivory" } }
 *   size      -> { variantOption: { name: "Size", value: "M" } }
 *   price     -> { price: { min: 2000, max: 4000 } }               (one filter, either bound optional)
 *   discount  -> { productMetafield: { namespace: "custom", key: "discount_band", value: "30" } }
 *                (no native discount filter: a Flow/app keeps the band metafield in sync)
 *   fabric    -> { productMetafield: { namespace: "custom", key: "fabric", value: "Cotton" } }
 *   occasion  -> { productMetafield: { namespace: "custom", key: "occasion", value: "Festive" } }
 *   sleeve    -> { productMetafield: { namespace: "custom", key: "sleeve", value: "3/4 sleeve" } }
 *   fit       -> { productMetafield: { namespace: "custom", key: "fit", value: "Anarkali" } }
 *   neck      -> { productMetafield: { namespace: "custom", key: "neck_type", value: "V-neck" } }
 *   workType  -> { productMetafield: { namespace: "custom", key: "work_type", value: "Zari" } }
 *   instock   -> { available: true }
 *   sub       -> { tag: "kurti-set" } (or query the child collection by handle)
 *
 * The easiest mapping is the `input` JSON Shopify returns on each filter value: the provider
 * keeps a slug -> input table from `products.filters` and sends those inputs back.
 * Sort keys are mapped in src/lib/listing/sort.ts. `filters[].values[].count` are already
 * faceted the same way buildFilterGroups computes them for the mock source.
 *
 * Pagination: `after` passes straight through as the Storefront cursor. `page` (?page=N on
 * a server render) fetches first: N * 24 in one request.
 */

/*
 * searchProducts -> Shopify Storefront API `search`
 *
 *   query Search($query: String!, $filters: [ProductFilter!], $sortKey: SearchSortKeys,
 *                $reverse: Boolean, $first: Int, $after: String) {
 *     search(query: $query, types: [PRODUCT], productFilters: $filters, sortKey: $sortKey,
 *            reverse: $reverse, first: $first, after: $after, unavailableProducts: LAST) {
 *       totalCount                                   -> total
 *       productFilters { id label type values { ... count input } }   -> filterGroups
 *       pageInfo { hasNextPage endCursor }          -> pageInfo
 *       nodes { ... on Product { ...ProductCard } } -> products (toCardData)
 *     }
 *   }
 *
 * - Filters map exactly as for getCollection above (Category -> { productType }).
 * - Sort: recommended -> RELEVANCE, price-asc / price-desc -> PRICE (+ reverse). SearchSortKeys
 *   has no CREATED or BEST_SELLING: "What's New", "Bestselling" and "Better Discount" sort
 *   the fetched set server-side, or are hidden on search.
 * - matchCount = totalCount of the same query without productFilters (first: 0); only
 *   needed to tell "no results" from "filters hide everything".
 * - Synonyms, plurals and typo tolerance come from the Search & Discovery app, configured
 *   with the SYNONYMS in src/lib/search/normalize.ts.
 *
 * predictiveSearch -> Shopify Storefront API `predictiveSearch`
 *
 *   query Predictive($query: String!) {
 *     predictiveSearch(query: $query, limit: 6, limitScope: EACH,
 *                      types: [QUERY, COLLECTION, PRODUCT]) {
 *       queries { text styledText }          -> suggestions (text; max 4)
 *       collections { handle title ... }     -> collections (max 3)
 *       products { ...ProductCard }          -> products (max 6, toCardData)
 *     }
 *   }
 *
 * predictiveSearch has no total count: "See all N results" asks search(first: 0) for
 * totalCount in the same request (see app/actions/search.ts).
 */

/*
 * loadWishlist / syncWishlist -> Shopify customer metafield `custom.wishlist`
 *
 * TODO(shopify): the metafield is a JSON list of product handles, newest first:
 *   ["kurti-ivory-chanderi-01", "saree-gold-silk-09"]
 * - loadWishlist: Customer Account API
 *     query { customer { metafield(namespace: "custom", key: "wishlist") { value } } }
 *   then map each handle to { handle, addedAt } (addedAt descending by position, so the
 *   sign-in merge keeps the order). Colour/variant are device-only details.
 * - syncWishlist: Customer Account API `metafieldsSet` with
 *     { ownerId: customer.id, namespace: "custom", key: "wishlist", type: "json",
 *       value: JSON.stringify(items.map((i) => i.handle)) }
 * Both use the customer's access token (session cookie, lib/auth) in place of customerId;
 * they are never cached.
 */

/*
 * getCustomer / getOrders / getOrder -> Shopify Customer Account API (a separate endpoint,
 * called with the customer's access token from the session cookie; never cached)
 *
 *   getCustomer  query { customer { id firstName lastName emailAddress { emailAddress
 *                marketingState } phoneNumber { phoneNumber } defaultAddress { id }
 *                addresses(first: 20) { nodes { ... } } } }
 *   updateCustomer      customerUpdate(input:), and customerEmailMarketingSubscribe /
 *                       Unsubscribe for acceptsMarketing
 *   createAddress       customerAddressCreate(address:, defaultAddress:)
 *   updateAddress       customerAddressUpdate(addressId:, address:, defaultAddress:)
 *   deleteAddress       customerAddressDelete(addressId:)
 *   setDefaultAddress   customerAddressUpdate(addressId:, defaultAddress: true)
 *   getOrders    query($first: Int!, $after: String, $query: String) { customer {
 *                orders(first: $first, after: $after, query: $query,
 *                       sortKey: PROCESSED_AT, reverse: true) { nodes { ... } pageInfo } } }
 *                filter -> query: "fulfillment_status:..." / "return_status:..."
 *   getOrder     query($id: ID!) { order(id: $id) { ... } } (null unless the customer's own)
 *
 * - id is a gid ("gid://shopify/Order/123"): put only the number in /account/orders/[id].
 * - fulfillmentStatus folds together Order.cancelledAt, returns and fulfillments[].status;
 *   "Packed" needs a fulfillment event or tag, as Shopify has no such status.
 * - Address: landmark and locality have no field; keep them in address2 or a metafield.
 */
