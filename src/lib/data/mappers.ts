import { discountPercent } from '@/lib/utils';
import type { Money, Product, ProductCardData, SizeAvailability, Variant } from '@/lib/types';

export { discountPercent };

/** Images a card carries: [0] primary, [1] hover; listing cards slide through all of them. */
const MAX_CARD_IMAGES = 6;

/** The variant whose price the card shows: cheapest available, else cheapest overall. */
function displayVariant(variants: Variant[]): Variant | undefined {
  const byPrice = [...variants].sort((a, b) => a.price.amount - b.price.amount);
  return byPrice.find((v) => v.available) ?? byPrice[0];
}

/** Sizes in option order; a size is available if any colour of it is in stock. */
function sizeAvailability(product: Product): SizeAvailability[] {
  const sizes = product.options.find((o) => o.name === 'Size')?.values ?? [];
  return sizes.map((size) => ({
    size,
    available: product.variants.some((v) => v.size === size && v.available),
  }));
}

/** Reduces a full Product to what a product card renders. Used by every data source. */
export function toCardData(product: Product): ProductCardData {
  const variant = displayVariant(product.variants);
  const price: Money = variant?.price ?? { amount: 0, currencyCode: 'INR' };
  const compareAtPrice = variant?.compareAtPrice ?? null;

  return {
    handle: product.handle,
    title: product.title,
    productType: product.productType,
    price,
    compareAtPrice,
    discountPercent: discountPercent(price, compareAtPrice),
    badge: product.badge ?? null,
    // The first colour's shots (all of them when photos are not tagged by colour).
    images: product.images
      .filter((image) => !image.colour || image.colour === product.images[0]?.colour)
      .slice(0, MAX_CARD_IMAGES),
    swatches: product.swatches,
    sizes: sizeAvailability(product),
  };
}
