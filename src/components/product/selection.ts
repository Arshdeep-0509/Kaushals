import { slugify } from '@/lib/listing/facets';
import type { ProductDetail } from '@/lib/types';

/* Variant selection helpers shared by the server page and the client ProductProvider. */

export type Selection = { colour: string; size: string | null };

/** Colour names in option order. */
export function productColours(product: ProductDetail): string[] {
  return product.options.find((o) => o.name === 'Colour')?.values ?? [];
}

/**
 * The variant the page opens on: ?colour= and ?size= (slugs) when they name a real variant,
 * else the first available variant (of the requested colour, when only that is given), else
 * the first variant.
 */
export function initialSelection(
  product: ProductDetail,
  query: { colour?: string; size?: string },
): Selection {
  const { variants } = product;
  const colour = productColours(product).find((c) => slugify(c) === query.colour);
  const pool = colour ? variants.filter((v) => v.colour === colour) : variants;
  const exact = pool.find((v) => slugify(v.size) === query.size);
  const pick = exact ?? pool.find((v) => v.available) ?? pool[0];
  return { colour: colour ?? pick?.colour ?? '', size: pick?.size ?? null };
}
