/**
 * Domain types for the storefront. They mirror our Shopify product CSV so the mock data
 * and the future Storefront API mapper produce identical shapes.
 */

import type { FilterGroup } from '@/lib/listing/filters';
import type { ActiveFilterChip, ListingState } from '@/lib/listing/state';

export type { ActiveFilterChip, FilterGroup, ListingState };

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

export type SizeAvailability = {
  size: string;
  available: boolean;
};

export type Collection = {
  handle: string;
  title: string;
  description: string;
  /** Card image (home categories, occasions). */
  image: Image;
  /** Wide banner at the top of the listing page. */
  banner: Image | null;
  /** Parent collection handle for breadcrumbs; null for the root ("all"). */
  parent: string | null;
  productCount: number;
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
