import type {
  Collection,
  CollectionQuery,
  CollectionResult,
  HomeContent,
  Product,
  ProductCardData,
} from '@/lib/types';

/**
 * The contract every data source implements (mock/ now, shopify/ later).
 * Pages never see this: they call the functions exported from '@/lib/data'.
 */
export type DataProvider = {
  getHomeContent(): Promise<HomeContent>;
  getCollections(): Promise<Collection[]>;
  /** Null when the handle does not exist. */
  getCollection(handle: string, query?: CollectionQuery): Promise<CollectionResult | null>;
  getProduct(handle: string): Promise<Product | null>;
  getProductHandles(): Promise<string[]>;
  searchProducts(query: string): Promise<ProductCardData[]>;
};

export const DEFAULT_PAGE_SIZE = 24;
