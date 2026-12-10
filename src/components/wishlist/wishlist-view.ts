import type { CartLinePreview } from '@/lib/cart/types';
import type { Image, Money, WishlistProduct } from '@/lib/types';
import type { WishlistItem } from '@/lib/wishlist/store';

/* What a wishlist card shows for a saved item, worked out from the item and the live product. */

type ProductVariant = WishlistProduct['variants'][number];

export type WishlistView = {
  colour: string;
  image: Image | undefined;
  price: Money;
  compareAtPrice: Money | null;
  /** Every variant of the product is unavailable. */
  soldOut: boolean;
  /** Sold out when saved, available now. */
  backInStock: boolean;
  /** Cheaper now than when saved. */
  priceDrop: boolean;
  /** The saved colour's sizes, in option order. */
  sizes: ProductVariant[];
  /** A saved, still available variant with a size: Move to bag adds it straight away. */
  direct: ProductVariant | null;
  /** The variant a "Notify me" form asks about (the saved one, else the colour's first). */
  notifyVariant: ProductVariant | undefined;
};

export function viewOf(item: WishlistItem | null, product: WishlistProduct): WishlistView {
  const { card, variants } = product;
  const saved = item?.variantId ? variants.find((v) => v.id === item.variantId) : undefined;
  const colour = saved?.colour ?? item?.colour ?? card.swatches[0]?.name ?? '';
  const sizes = variants.filter((v) => v.colour === colour);
  const inColour = sizes.length ? sizes : variants;
  const priced = saved ?? inColour.find((v) => v.available) ?? inColour[0];
  const price = priced?.price ?? card.price;
  const soldOut = !variants.some((v) => v.available);
  const available = saved ? saved.available : inColour.some((v) => v.available);

  return {
    colour,
    image: inColour[0]?.image ?? card.images[0],
    price,
    compareAtPrice: priced ? priced.compareAtPrice : card.compareAtPrice,
    soldOut,
    backInStock: item?.availableAtAdd === false && available,
    priceDrop: item?.priceAtAdd !== undefined && price.amount < item.priceAtAdd,
    sizes: inColour,
    direct: saved?.available ? saved : null,
    notifyVariant: saved ?? inColour[0],
  };
}

/** Optimistic bag line for a variant of a saved product. */
export function previewOf(product: WishlistProduct, variant: ProductVariant): CartLinePreview {
  const { card, variants } = product;
  return {
    productHandle: card.handle,
    title: card.title,
    productType: card.productType,
    colour: variant.colour,
    size: variant.size,
    image: variant.image ?? card.images[0] ?? null,
    price: variant.price,
    compareAtPrice: variant.compareAtPrice,
    quantityAvailable: variant.quantityAvailable,
    sizeOptions: variants
      .filter((v) => v.colour === variant.colour)
      .map((v) => ({ size: v.size, variantId: v.id, available: v.available })),
  };
}

export type WishlistSort = 'recent' | 'price-asc' | 'price-desc' | 'back-in-stock';

export const WISHLIST_SORTS: { value: WishlistSort; label: string }[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'back-in-stock', label: 'Back in stock first' },
];

type Row = { item: WishlistItem | null; product: WishlistProduct; view: WishlistView };

/** Sorted copy. Ties keep the list order (newest saved first). */
export function sortRows<T extends Row>(rows: readonly T[], sort: WishlistSort): T[] {
  const indexed = rows.map((row, index) => ({ row, index }));
  const rank = (row: Row) => (row.view.backInStock ? 0 : row.view.soldOut ? 2 : 1); // back in stock, available, sold out
  const compare: Record<WishlistSort, (a: Row, b: Row) => number> = {
    recent: () => 0,
    'price-asc': (a, b) => a.view.price.amount - b.view.price.amount,
    'price-desc': (a, b) => b.view.price.amount - a.view.price.amount,
    'back-in-stock': (a, b) => rank(a) - rank(b),
  };
  return indexed
    .sort((a, b) => compare[sort](a.row, b.row) || a.index - b.index)
    .map(({ row }) => row);
}
