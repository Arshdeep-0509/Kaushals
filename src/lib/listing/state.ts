import {
  DISCOUNT_STEPS,
  FACET_BY_ID,
  IN_STOCK_LABEL,
  MULTI_FACET_IDS,
  discountLabel,
  facetValueLabel,
  formatPriceParam,
  isMultiFacet,
  parsePriceParam,
  priceLabel,
  type FilterGroupId,
  type MultiFacetId,
  type PriceRange,
} from './facets';
import type { FilterGroup } from './filters';
import { DEFAULT_SORT, type SortKey } from './sort';

/*
 * Listing state <-> URL. Client-safe (no zod): the filter UI and useListingState import this.
 * Parsing untrusted query strings happens on the server in ./url-state (zod).
 *
 *   ?colour=gold,ivory&discount=30&fabric=cotton&instock=1&page=2&price=2000-4000
 *    &size=m&sort=price-asc&sub=kurti-sets
 *
 * Serialisation is canonical: keys sorted, values sorted and de-duplicated, defaults
 * omitted. Equal states always produce the same URL, which keeps links shareable and
 * cache keys stable.
 */

export type { PriceRange };

export type ListingState = {
  /** Selected slugs per multi-value group, sorted. */
  filters: Record<MultiFacetId, string[]>;
  price: PriceRange | null;
  /** Minimum discount percent (radio), e.g. 30 = "30% and above". */
  discount: number | null;
  inStock: boolean;
  sort: SortKey;
  /** 1-based. Page N renders products 1..N*24 ("load more" on the server). */
  page: number;
  /** Sub-collection handle chosen from the chips, e.g. "kurti-sets". */
  sub: string | null;
};

export type ActiveFilterChip = {
  group: FilterGroupId;
  value: string;
  label: string;
};

export const MAX_PAGE = 100;

/**
 * What a listing shows: a collection, or the results for a search query. Client listing
 * controls pass it to the loadMoreProducts / countProducts server actions.
 */
export type ListingScope = { collection: string } | { search: string };

/** Every query key the listing owns. Other keys (e.g. `q` on search) are left alone. */
export const LISTING_PARAMS: readonly string[] = [
  ...MULTI_FACET_IDS.map((id) => FACET_BY_ID[id].param),
  'price',
  'discount',
  'instock',
  'sort',
  'page',
  'sub',
];

const emptyFilters = (): Record<MultiFacetId, string[]> =>
  Object.fromEntries(MULTI_FACET_IDS.map((id) => [id, []])) as unknown as Record<
    MultiFacetId,
    string[]
  >;

export function createListingState(overrides: Partial<ListingState> = {}): ListingState {
  return {
    price: null,
    discount: null,
    inStock: false,
    sort: DEFAULT_SORT,
    page: 1,
    sub: null,
    ...overrides,
    filters: { ...emptyFilters(), ...overrides.filters },
  };
}

export const DEFAULT_LISTING_STATE: ListingState = createListingState();

export const uniqueSorted = (values: Iterable<string>) => [...new Set(values)].sort();

/**
 * Canonical query string without the leading "?". Empty string for the default state.
 * `defaultSort` is the collection's own default (e.g. "new" on New Arrivals): it is left
 * out of the URL like any other default.
 */
export function serializeListingState(
  state: ListingState,
  defaultSort: SortKey = DEFAULT_SORT,
): string {
  const entries: [string, string][] = [];

  for (const id of MULTI_FACET_IDS) {
    const values = uniqueSorted(state.filters[id]);
    if (values.length) entries.push([FACET_BY_ID[id].param, values.join(',')]);
  }
  if (state.price) entries.push(['price', formatPriceParam(state.price)]);
  if (state.discount !== null) entries.push(['discount', String(state.discount)]);
  if (state.inStock) entries.push(['instock', '1']);
  if (state.sort !== defaultSort) entries.push(['sort', state.sort]);
  if (state.page > 1) entries.push(['page', String(state.page)]);
  if (state.sub) entries.push(['sub', state.sub]);

  return entries
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${encodeValue(value)}`)
    .join('&');
}

/** Encodes everything except the separators we rely on (",", "-"), so URLs stay readable. */
function encodeValue(value: string) {
  return value
    .split(',')
    .map((part) => encodeURIComponent(part))
    .join(',');
}

/** Any change to what is shown starts again from page 1. */
const withFirstPage = (state: ListingState): ListingState => ({ ...state, page: 1 });

/**
 * Toggles one option. Multi-value groups add/remove the value; discount and price
 * presets select or deselect (radio); availability flips "in stock only".
 */
export function toggleValue(
  state: ListingState,
  group: FilterGroupId,
  value: string,
): ListingState {
  if (isMultiFacet(group)) {
    const current = state.filters[group];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : uniqueSorted([...current, value]);
    return withFirstPage({ ...state, filters: { ...state.filters, [group]: next } });
  }
  switch (group) {
    case 'availability':
      return withFirstPage({ ...state, inStock: !state.inStock });
    case 'discount': {
      const step = Number(value);
      if (!(DISCOUNT_STEPS as readonly number[]).includes(step)) return state;
      return withFirstPage({ ...state, discount: state.discount === step ? null : step });
    }
    case 'price': {
      const range = parsePriceParam(value);
      if (!range) return state;
      const same = state.price && formatPriceParam(state.price) === formatPriceParam(range);
      return withFirstPage({ ...state, price: same ? null : range });
    }
  }
}

/** Sets a custom price range (slider). Null clears it. */
export function setRange(state: ListingState, range: PriceRange | null): ListingState {
  const valid = range ? parsePriceParam(formatPriceParam(range)) : null;
  return withFirstPage({ ...state, price: valid });
}

export function setSort(state: ListingState, sort: SortKey): ListingState {
  return withFirstPage({ ...state, sort });
}

export function setPage(state: ListingState, page: number): ListingState {
  return { ...state, page: Math.min(MAX_PAGE, Math.max(1, Math.floor(page))) };
}

export function setSub(state: ListingState, sub: string | null): ListingState {
  return withFirstPage({ ...state, sub });
}

export function clearGroup(state: ListingState, group: FilterGroupId): ListingState {
  if (isMultiFacet(group)) {
    return withFirstPage({ ...state, filters: { ...state.filters, [group]: [] } });
  }
  switch (group) {
    case 'availability':
      return withFirstPage({ ...state, inStock: false });
    case 'discount':
      return withFirstPage({ ...state, discount: null });
    case 'price':
      return withFirstPage({ ...state, price: null });
  }
}

/** Removes every filter; keeps the sort order and the sub-collection chip. */
export function clearAll(state: ListingState): ListingState {
  return createListingState({ sort: state.sort, sub: state.sub });
}

/** Selected URL values for a group, in the same shape for every group type. */
export function selectedValues(state: ListingState, group: FilterGroupId): string[] {
  if (isMultiFacet(group)) return state.filters[group];
  switch (group) {
    case 'availability':
      return state.inStock ? ['1'] : [];
    case 'discount':
      return state.discount !== null ? [String(state.discount)] : [];
    case 'price':
      return state.price ? [formatPriceParam(state.price)] : [];
  }
}

export function activeFilterCount(state: ListingState): number {
  return (Object.keys(FACET_BY_ID) as FilterGroupId[]).reduce(
    (sum, id) => sum + selectedValues(state, id).length,
    0,
  );
}

/**
 * One removable chip per selected value, in group order. Only groups present in `groups`
 * produce chips, so filters that do not apply to the collection are not shown.
 */
export function activeFilterChips(state: ListingState, groups: FilterGroup[]): ActiveFilterChip[] {
  return groups.flatMap((group) =>
    selectedValues(state, group.id).map((value) => ({
      group: group.id,
      value,
      label: chipLabel(group, value),
    })),
  );
}

function chipLabel(group: FilterGroup, value: string): string {
  if (group.id === 'availability') return IN_STOCK_LABEL;
  if (group.id === 'discount') return discountLabel(Number(value));
  if (group.id === 'price') {
    const range = parsePriceParam(value);
    return range ? priceLabel(range) : value;
  }
  const option = [...group.options, ...group.moreOptions].find((o) => o.value === value);
  return option?.label ?? facetValueLabel(group.id, value);
}
