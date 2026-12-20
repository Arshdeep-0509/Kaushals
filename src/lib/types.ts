/**
 * Domain types for the storefront. They mirror our Shopify product CSV so the mock data
 * and the future Storefront API mapper produce identical shapes.
 */

import type { FilterGroupId } from '@/lib/listing/facets';
import type { FilterGroup } from '@/lib/listing/filters';
import type { SortKey } from '@/lib/listing/sort';
import type { ActiveFilterChip, ListingState } from '@/lib/listing/state';

export type { ActiveFilterChip, FilterGroup, ListingState };
export type { WishlistItem } from '@/lib/wishlist/store';

export type CurrencyCode = 'INR';

export type Money = {
  /** Whole rupees. */
  amount: number;
  currencyCode: CurrencyCode;
};

/** `url: null` means no photo yet: render <ImagePlaceholder> with `label`. */
export type Image = {
  url: string | null;
  alt: string;
  width: number;
  height: number;
  label?: string;
  /** Product photos: the colour this shot shows. Shopify: variant media / alt-text convention. */
  colour?: string;
};

export type ProductType = 'Kurti' | 'Lehenga' | 'Saree';

export type ProductOption = {
  name: 'Size' | 'Colour';
  values: string[];
};

export type Variant = {
  id: string;
  sku: string;
  title: string;
  size: string;
  colour: string;
  price: Money;
  compareAtPrice: Money | null;
  available: boolean;
  quantityAvailable: number;
  image?: Image;
};

export type ColourSwatch = {
  name: string;
  hex: string;
};

export type ProductMeta = {
  fabric?: string;
  fit?: string;
  collar?: string;
  sleeve?: string;
  occasion?: string;
  discountBand?: string;
  workType?: string;
  neckType?: string;
  setContents?: string;
  blouseIncluded?: string;
  sareeLength?: string;
  pattern?: string;
  care?: string;
};

export type ProductBadge = 'New' | 'Sale' | 'Sold out';

export type Product = {
  id: string;
  handle: string;
  title: string;
  descriptionHtml: string;
  vendor: string;
  productType: ProductType;
  tags: string[];
  options: ProductOption[];
  variants: Variant[];
  images: Image[];
  swatches: ColourSwatch[];
  meta: ProductMeta;
  seo: { title: string; description: string };
  badge?: ProductBadge;
  /** ISO timestamp the product was created; drives "What's New" and New Arrivals. */
  createdAt: string;
};

export type BreadcrumbLink = { label: string; href: string };

/** A variant with the product fields a cart line needs (cart pricing on the server). */
export type VariantLookup = {
  variant: Variant;
  product: Pick<Product, 'handle' | 'title' | 'productType'>;
  /** Every size of the same colour (for "change size" in the bag), in option order. */
  sizes: { size: string; variantId: string; available: boolean }[];
};

/**
 * Body-measurement chart for a product type. Numbers are inches (the size guide converts
 * to cm); strings (e.g. "5.5 m") are shown as they are.
 */
export type SizeChart = {
  productType: ProductType;
  columns: { key: string; label: string }[];
  rows: { size: string; values: (number | string)[] }[];
};

/** The product page's data: the product plus its trail and recommendation handles. */
export type ProductDetail = Product & {
  /** Home / <category> / <product>; the last item is the product itself. */
  breadcrumbs: BreadcrumbLink[];
  /** Similar pieces (same category), best sellers first. */
  related: string[];
  /** Pieces that pair with it (other categories, shared occasion). */
  complementary: string[];
};

/** Everything a product card needs, and nothing more. Built by `toCardData`. */
export type ProductCardData = Pick<Product, 'handle' | 'title' | 'productType' | 'swatches'> & {
  price: Money;
  compareAtPrice: Money | null;
  /** Whole percent off, e.g. 20. Null when not on sale. */
  discountPercent: number | null;
  badge: ProductBadge | null;
  /** Gallery order, up to 6: [0] primary, [1] hover; listing cards slide through all of them. */
  images: Image[];
  /** Size options in display order; available if any colourway is in stock. For quick add. */
  sizes: SizeAvailability[];
};

/** A saved product as the wishlist page needs it: its card plus every variant. */
export type WishlistProduct = {
  card: ProductCardData;
  /** For the size picker, the saved colour's photo and price, and sold-out checks. */
  variants: Pick<
    Variant,
    | 'id'
    | 'size'
    | 'colour'
    | 'available'
    | 'quantityAvailable'
    | 'price'
    | 'compareAtPrice'
    | 'image'
  >[];
};

export type SizeAvailability = {
  size: string;
  available: boolean;
  /** Variant to add for this size, preferring the card's colour (quick add). */
  variantId?: string;
  /** That variant's colour. */
  colour?: string;
};

export type Collection = {
  handle: string;
  title: string;
  description: string;
  /** Search and share description; the page's own description is used without it. */
  seo?: { description: string };
  /** Card image (home categories, occasions). */
  image: Image;
  /** Wide banner at the top of the listing page. */
  banner: Image | null;
  /** Parent collection handle for breadcrumbs; null for the root ("all"). */
  parent: string | null;
  productCount: number;
  /**
   * category: a product type (Kurti, Lehenga, Saree); curated: New Arrivals, Bestsellers,
   * Sale; occasion: Everyday, Festive…; sub: a sub-collection chip (Kurti sets, Co-ords);
   * root: All Products. Shopify: a `custom.kind` collection metafield.
   */
  kind: CollectionKind;
  /** How the listing page behaves for this collection. Shopify: collection metafields. */
  listing: CollectionListing;
};

export type CollectionKind = 'root' | 'category' | 'curated' | 'occasion' | 'sub';

export type CollectionListing = {
  /** Sort used when the URL has none; never written to the URL. Default "recommended". */
  defaultSort?: SortKey;
  /** Filter group shown first (e.g. Discount on Sale). */
  leadFilter?: FilterGroupId;
  /** Filter groups that make no sense here (e.g. Occasion on an occasion collection). */
  hiddenFilters?: FilterGroupId[];
  /** Small label above the H1, e.g. "Shop by occasion". */
  eyebrow?: string;
  /** Badge every in-stock card shows here (New Arrivals: "New"). */
  badge?: ProductBadge;
};

/** Pagination options alongside the listing state. */
export type CollectionPageOptions = {
  /** Page size. Defaults to 24. */
  first?: number;
  /** Cursor from a previous page's `pageInfo.endCursor` ("load more" on the client). */
  after?: string;
};

export type PageInfo = {
  hasNextPage: boolean;
  endCursor: string | null;
};

export type CollectionResult = {
  collection: Collection;
  products: ProductCardData[];
  /** Products matching the filters, across all pages. */
  total: number;
  filterGroups: FilterGroup[];
  appliedChips: ActiveFilterChip[];
  /** The state actually applied: filters that do not apply to this collection are dropped. */
  state: ListingState;
  pageInfo: PageInfo;
  /** Highest discount in the whole collection (before filters), for "Up to XX% off". */
  maxDiscountPercent: number | null;
  /**
   * Zero results with filters applied: the single selected value whose removal brings back
   * the most products, and how many. Null otherwise.
   */
  suggestion: { chip: ActiveFilterChip; total: number } | null;
};

/**
 * The /search results page: a listing (filters, sort, pages) over the products matching
 * `query`. Shopify: `search(query:, types: [PRODUCT], productFilters:, sortKey:)`.
 */
export type SearchResult = Omit<CollectionResult, 'collection' | 'maxDiscountPercent'> & {
  /** The query as searched (trimmed). */
  query: string;
  /** Matches before filters. 0 = "no results"; total 0 with matches = filters hide them. */
  matchCount: number;
};

/**
 * The search overlay's as-you-type results. Shopify: `predictiveSearch(query:, limit:,
 * types: [QUERY, COLLECTION, PRODUCT])` -> queries / collections / products.
 */
export type PredictiveSearchResult = {
  query: string;
  /** Query completions, max 4 (Shopify `queries[].text`). */
  suggestions: string[];
  /** Max 3. */
  collections: Collection[];
  /** Max 6, best first. */
  products: ProductCardData[];
};

/** Sub-category chips for a collection page. */
export type CollectionNeighbours = {
  current: Collection;
  parent: Collection | null;
  /** Collections whose parent is `current`. */
  children: Collection[];
  /** Other collections under the same parent (excludes `current`). */
  siblings: Collection[];
};

export type ResponsiveMedia = {
  type: 'image' | 'video';
  desktop: Image;
  tablet: Image;
  mobile: Image;
};

export type HeroSlide = {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  media: ResponsiveMedia;
};

export type InstagramPost = {
  id: string;
  kind: 'reel' | 'post';
  image: Image;
  href: string;
};

export type Editorial = {
  eyebrow: string;
  title: string;
  /** Part of `title` set in italic. */
  titleItalic?: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  image: Image;
};

export type Occasion = {
  label: string;
  href: string;
  image: Image;
};

/** lucide-react icon names used by the promise strip. */
export type PromiseIcon = 'Sparkles' | 'Truck' | 'RotateCcw' | 'Lock';

export type BrandPromise = {
  icon: PromiseIcon;
  title: string;
  text: string;
};

/** Eyebrow + title for a home section, optionally with a "View all" style link. */
export type SectionCopy = {
  eyebrow?: string;
  title: string;
  /** Part of `title` set in italic. */
  titleItalic?: string;
  /** Supporting line under the title. */
  body?: string;
  action?: { label: string; href: string };
  /** Longer label for the full-width mobile button, e.g. "View all bestsellers". */
  mobileActionLabel?: string;
};

export type HomeSectionCopy = {
  categories: SectionCopy;
  newArrivals: SectionCopy;
  occasions: SectionCopy;
  bestsellers: SectionCopy;
  instagram: SectionCopy;
  newsletter: SectionCopy;
};

export type HomeContent = {
  /** Section headings (Shopify metaobject later). */
  sectionCopy: HomeSectionCopy;
  hero: HeroSlide[];
  categories: Collection[];
  newArrivals: ProductCardData[];
  editorial: Editorial;
  occasions: Occasion[];
  bestsellers: ProductCardData[];
  promises: BrandPromise[];
  instagram: InstagramPost[];
};
