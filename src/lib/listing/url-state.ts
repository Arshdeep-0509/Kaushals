import { z } from 'zod';

import {
  DISCOUNT_STEPS,
  FACET_BY_ID,
  MULTI_FACET_IDS,
  parsePriceParam,
  type MultiFacetId,
} from './facets';
import { SORT_KEYS, DEFAULT_SORT, type SortKey } from './sort';
import { MAX_PAGE, createListingState, uniqueSorted, type ListingState } from './state';

/*
 * Parses untrusted query strings into a ListingState, validated with zod. Server-side
 * (pages, data layer, tests): zod stays out of the client bundle, so client components
 * import the helpers from ./state instead. Everything in ./state is re-exported here.
 *
 * Invalid input never throws: unknown keys and values are ignored, malformed ones fall
 * back to the default.
 */

export * from './state';

/** URLSearchParams (incl. Next's ReadonlyURLSearchParams) or a page's `searchParams` object. */
export type RawParams = URLSearchParams | Record<string, string | string[] | undefined>;

/** Flattens either shape to key -> comma-joined string; repeated keys merge. */
function flatten(params: RawParams): Record<string, string> {
  const pairs: [string, string][] =
    params instanceof URLSearchParams
      ? [...params.entries()]
      : Object.entries(params).flatMap(([key, value]) =>
          (value === undefined ? [] : Array.isArray(value) ? value : [value]).map(
            (v): [string, string] => [key, v],
          ),
        );
  const out: Record<string, string> = {};
  for (const [key, value] of pairs)
    out[key] = out[key] !== undefined ? `${out[key]},${value}` : value;
  return out;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Comma list validated item by item against the group's vocabulary; bad items dropped. */
function listOf(id: MultiFacetId) {
  const values = FACET_BY_ID[id].values.map((v) => v.value) as [string, ...string[]];
  const item = z.enum(values);
  return z
    .string()
    .optional()
    .catch(undefined)
    .transform((raw) =>
      uniqueSorted(
        (raw ?? '')
          .split(',')
          .map((v) => v.trim().toLowerCase())
          .filter((v) => item.safeParse(v).success),
      ),
    );
}

const priceSchema = z
  .string()
  .transform((raw, ctx) => {
    const range = parsePriceParam(raw);
    if (!range) {
      ctx.addIssue({ code: 'custom', message: 'Invalid price range' });
      return z.NEVER;
    }
    return range;
  })
  .nullable()
  .catch(null);

const discountSchema = z
  .enum(DISCOUNT_STEPS.map(String) as [string, ...string[]])
  .transform(Number)
  .nullable()
  .catch(null);

const filtersSchema = z.object(
  Object.fromEntries(MULTI_FACET_IDS.map((id) => [FACET_BY_ID[id].param, listOf(id)])) as Record<
    string,
    ReturnType<typeof listOf>
  >,
);

const schema = z.object({
  price: priceSchema,
  discount: discountSchema,
  instock: z
    .enum(['1', 'true'])
    .transform(() => true)
    .catch(false),
  sort: z.enum(SORT_KEYS).nullable().catch(null),
  page: z
    .string()
    .regex(/^[1-9]\d{0,2}$/)
    .transform(Number)
    .pipe(z.number().max(MAX_PAGE))
    .catch(1),
  sub: z.string().max(64).regex(SLUG).nullable().catch(null),
});

/**
 * Untrusted query -> ListingState. `defaultSort` is the collection's default, used when the
 * URL has no (valid) sort; it must match what serializeListingState left out.
 */
export function parseListingParams(
  params: RawParams,
  { defaultSort = DEFAULT_SORT }: { defaultSort?: SortKey } = {},
): ListingState {
  const flat = flatten(params);
  const filters = filtersSchema.parse(flat);
  const parsed = schema.parse({ price: null, discount: null, sub: null, sort: null, ...flat });

  return createListingState({
    filters: Object.fromEntries(
      MULTI_FACET_IDS.map((id) => [id, filters[FACET_BY_ID[id].param] ?? []]),
    ) as Record<MultiFacetId, string[]>,
    price: parsed.price,
    discount: parsed.discount,
    inStock: parsed.instock,
    sort: parsed.sort ?? defaultSort,
    page: parsed.page,
    sub: parsed.sub,
  });
}
