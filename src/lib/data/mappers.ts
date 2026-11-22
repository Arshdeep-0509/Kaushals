import type { Money, Product, ProductCardData, Variant } from '@/lib/types';

/** Whole percent saved, e.g. compare 5,000 → price 4,000 = 20. Null when not discounted. */
export function discountPercent(price: Money, compareAtPrice: Money | null): number | null {
  if (!compareAtPrice || compareAtPrice.amount <= price.amount) return null;
  return Math.round(((compareAtPrice.amount - price.amount) / compareAtPrice.amount) * 100);
}

/** The variant whose price the card shows: cheapest available, else cheapest overall. */
function displayVariant(variants: Variant[]): Variant | undefined {
  const byPrice = [...variants].sort((a, b) => a.price.amount - b.price.amount);
  return byPrice.find((v) => v.available) ?? byPrice[0];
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
    images: product.images.slice(0, 2),
    swatches: product.swatches,
  };
}
