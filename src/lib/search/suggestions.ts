import { ROUTES } from '@/lib/constants';
import { productColours } from '@/lib/design-tokens';
import { PRODUCT_TYPES, slugify } from '@/lib/listing/facets';

import { normalizeWord, tokenize, words } from './normalize';

/* "No results" helpers: the three pills under "Check the spelling, or try one of these:". */

export type SearchLink = { label: string; href: string };

/** Edit distance (insert, delete, substitute), for "closest category" on misspellings. */
export function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j]! + 1,
        current[j - 1]! + 1,
        previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length]!;
}

/** The product type closest to any word of the query ("kurt", "sarree" -> nearest). */
export function closestCategory(query: string) {
  const terms = words(query).map(normalizeWord);
  let best = { type: PRODUCT_TYPES[0]!, distance: Infinity };
  for (const type of PRODUCT_TYPES) {
    const name = type.toLowerCase();
    for (const term of terms) {
      const distance = editDistance(term, name);
      if (distance < best.distance) best = { type, distance };
    }
  }
  return best.type;
}

/** The first catalogue colour named in the query ("velvet kurti blue" -> Blue), if any. */
export function colourInQuery(query: string): string | null {
  const terms = new Set(tokenize(query));
  return Object.keys(productColours).find((name) => terms.has(name.toLowerCase())) ?? null;
}

/**
 * Closest category, a colour from the query (else Bestsellers), and New In. Links go to
 * listings rather than to new searches, so a dead-end query never leads to another one.
 */
export function noResultLinks(query: string): SearchLink[] {
  const category = closestCategory(query);
  const colour = colourInQuery(query);
  return [
    { label: category, href: ROUTES.collection(category.toLowerCase()) },
    colour
      ? { label: colour, href: `${ROUTES.shop}?colour=${slugify(colour)}` }
      : { label: 'Bestsellers', href: ROUTES.collection('bestsellers') },
    { label: 'New In', href: ROUTES.collection('new-arrivals') },
  ];
}
