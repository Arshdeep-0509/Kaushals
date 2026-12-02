import type {
  Collection,
  CollectionNeighbours,
  CollectionPageOptions,
  CollectionResult,
  HomeContent,
  ListingState,
  ProductCardData,
  ProductDetail,
  ProductType,
  SizeChart,
  VariantLookup,
} from '@/lib/types';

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
  /** Cards for the given handles, in that order; unknown handles are skipped. */
  getCardsByHandles(handles: string[]): Promise<ProductCardData[]>;
  /** Variants by id with their product's handle, title and type; unknown ids are skipped. */
  getVariants(ids: string[]): Promise<VariantLookup[]>;
  searchProducts(query: string): Promise<ProductCardData[]>;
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
