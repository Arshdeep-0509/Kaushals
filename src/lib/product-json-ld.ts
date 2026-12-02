import type { ItemAvailability, Offer, Product as ProductLd, WithContext } from 'schema-dts';

import { slugify } from '@/lib/listing/facets';
import { SITE_NAME } from '@/lib/constants';
import type { Product } from '@/lib/types';

const AVAILABILITY: Record<'in' | 'out', ItemAvailability> = {
  in: 'https://schema.org/InStock',
  out: 'https://schema.org/OutOfStock',
};

/**
 * schema.org Product for a product page (typed with schema-dts so the shape stays valid
 * for Google's Product rich results): name, images when real photos exist, description,
 * SKU, brand, and one Offer per variant with its own ?colour=&size= URL. No rating yet.
 */
export function productJsonLd(product: Product, siteUrl: string): WithContext<ProductLd> {
  const base = `${siteUrl.replace(/\/$/, '')}/products/${product.handle}`;
  const images = product.images.flatMap((image) => (image.url ? [image.url] : []));
  const first = product.variants[0];

  const offers: Offer[] = product.variants.map((variant) => ({
    '@type': 'Offer',
    sku: variant.sku,
    price: variant.price.amount.toFixed(2),
    priceCurrency: variant.price.currencyCode,
    availability: AVAILABILITY[variant.available ? 'in' : 'out'],
    itemCondition: 'https://schema.org/NewCondition',
    url: `${base}?colour=${slugify(variant.colour)}&size=${slugify(variant.size)}`,
  }));

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.seo.description,
    ...(images.length ? { image: images } : {}),
    ...(first ? { sku: first.sku } : {}),
    brand: { '@type': 'Brand', name: SITE_NAME },
    category: product.productType,
    url: base,
    offers,
  };
}
