import { slugify } from '@/lib/listing/facets';
import type { ProductDetail } from '@/lib/types';

/* Variant selection helpers shared by the server page and the client ProductProvider. */

export type Selection = { colour: string; size: string | null };

/** Colour names in option order. */
export function productColours(product: ProductDetail): string[] {
  return product.options.find((o) => o.name === 'Colour')?.values ?? [];
}

/**
 * What the page opens on. Colour: ?colour= when it is real, else the first available
 * variant's colour. Size: only from ?size= (shoppers choose their own size, so "Select
 * size" and the size prompt mean something); null otherwise.
 */
export function initialSelection(
  product: ProductDetail,
  query: { colour?: string; size?: string },
): Selection {
  const { variants } = product;
  const colour = productColours(product).find((c) => slugify(c) === query.colour);
  const pool = colour ? variants.filter((v) => v.colour === colour) : variants;
  const exact = query.size ? pool.find((v) => slugify(v.size) === query.size) : undefined;
  const pick = exact ?? pool.find((v) => v.available) ?? pool[0];
  return { colour: colour ?? pick?.colour ?? '', size: exact?.size ?? null };
}
