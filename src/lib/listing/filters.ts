import type { Product, ProductCardData, ProductType } from '@/lib/types';

import {
  FACETS,
  MULTI_FACET_IDS,
  isMultiFacet,
  parsePriceParam,
  slugify,
  type FacetDefinition,
  type FilterGroupId,
  type FilterType,
  type MultiFacetId,
  type PriceRange,
} from './facets';
import {
  activeFilterChips,
  selectedValues,
  toggleValue,
  type ActiveFilterChip,
  type ListingState,
} from './state';

/*
 * Faceted filtering for listing pages, Myntra style: the count next to each option is the
 * number of products you would see if you added that option, given every OTHER group's
 * selection. Selecting Ivory narrows Size, Fabric... but the other colours keep their counts.
 *
 * Matching follows Shopify's productFilters semantics: values within a group are OR'd,
 * groups are AND'd, and a variant option (colour, size) matches if any variant has it.
 * With "in stock only", colour and size consider available variants only.
 *
 * The mock source runs this in memory. With Shopify the API returns the filters and counts
 * (`collection.products.filters`) and the provider maps them onto FilterGroup.
 */

export type FilterOption = {
  /** URL value (slug). */
  value: string;
  label: string;
  /** Products this option would show, given the other groups' selections. */
  count: number;
  /** Swatch colour. */
  hex?: string;
  selected: boolean;
  /** Count is 0 and the option is not selected. Render it, but disabled. */
  disabled: boolean;
};

export type FilterGroup = {
  id: FilterGroupId;
  label: string;
  type: FilterType;
  /** Query-string key. */
  param: string;
  appliesTo?: ProductType[];
  /** Shown up front: the first 6 options, plus any selected option from the rest. */
  options: FilterOption[];
  /** Behind "+ N more". Empty for short groups and size grids. */
  moreOptions: FilterOption[];
  /** Number of selected values in this group. */
  selectedCount: number;
  /** Price groups only: lowest and highest price in the collection, for a slider. */
  range?: { min: number; max: number };
};

/** One product as the listing engine sees it. */
export type ListingItem = {
  product: Product;
  /** Card data: the shown price and discount come from here. */
  card: ProductCardData;
  /** 1 = best selling. */
  salesRank: number;
};

export type FilterContext = {
  /** Show the Category group (only /shop and search). */
  includeCategory: boolean;
  /** Shown first (e.g. Discount on Sale). */
  leadGroup?: FilterGroupId;
  /** Never shown (e.g. Occasion on an occasion collection). */
  hiddenGroups?: readonly FilterGroupId[];
};

export const VISIBLE_OPTIONS = 6;

/* ------------------------------------------------------------------ matching */

function variantsFor(item: ListingItem, inStock: boolean) {
  return inStock ? item.product.variants.filter((v) => v.available) : item.product.variants;
}

function splitList(value: string | undefined): string[] {
  return value
    ? value
        .split(',')
        .map((v) => slugify(v))
        .filter(Boolean)
    : [];
}

/** Slugs a product has for a multi-value group. */
export function facetValues(item: ListingItem, id: MultiFacetId, inStock = false): string[] {
  const { product } = item;
  switch (id) {
    case 'category':
      return [slugify(product.productType)];
    case 'colour':
      return [...new Set(variantsFor(item, inStock).map((v) => slugify(v.colour)))];
    case 'size':
      return [...new Set(variantsFor(item, inStock).map((v) => slugify(v.size)))];
    case 'fabric':
      return splitList(product.meta.fabric);
    case 'occasion':
      return splitList(product.meta.occasion);
    case 'sleeve':
      return splitList(product.meta.sleeve);
    case 'fit':
      return splitList(product.meta.fit);
    case 'neck':
      return splitList(product.meta.neckType);
    case 'workType':
      return splitList(product.meta.workType);
    case 'sareeLength':
      return product.productType === 'Saree' ? splitList(product.meta.sareeLength) : [];
    case 'blouse':
      if (product.productType !== 'Saree' || !product.meta.blouseIncluded) return [];
      return [product.meta.blouseIncluded.startsWith('Yes') ? 'with-blouse' : 'without-blouse'];
  }
}

export function inPriceRange(amount: number, range: PriceRange): boolean {
  return (range.min === null || amount >= range.min) && (range.max === null || amount <= range.max);
}

function isAvailable(item: ListingItem) {
  return item.product.variants.some((v) => v.available);
}

/** Does the item satisfy one group's selection? An empty selection always matches. */
function matchesGroup(item: ListingItem, state: ListingState, id: FilterGroupId): boolean {
  if (isMultiFacet(id)) {
    const wanted = state.filters[id];
    if (wanted.length === 0) return true;
    const has = facetValues(item, id, state.inStock);
    return wanted.some((value) => has.includes(value));
  }
  switch (id) {
    case 'price':
      return state.price === null || inPriceRange(item.card.price.amount, state.price);
    case 'discount':
      return state.discount === null || (item.card.discountPercent ?? 0) >= state.discount;
    case 'availability':
      return !state.inStock || isAvailable(item);
  }
}

const GROUP_IDS: FilterGroupId[] = FACETS.map((f) => f.id);

/** Matches every group except `except` (used for faceted counts). */
function matchesAll(item: ListingItem, state: ListingState, except?: FilterGroupId) {
  return GROUP_IDS.every((id) => id === except || matchesGroup(item, state, id));
}

export function applyFilters<T extends ListingItem>(items: readonly T[], state: ListingState): T[] {
  return items.filter((item) => matchesAll(item, state));
}

/* -------------------------------------------------------------- applicability */

function typesIn(items: readonly ListingItem[]): Set<ProductType> {
  return new Set(items.map((i) => i.product.productType));
}

function applies(facet: FacetDefinition, types: Set<ProductType>, context: FilterContext) {
  if (context.hiddenGroups?.includes(facet.id)) return false;
  if (facet.id === 'category') return context.includeCategory;
  return !facet.appliesTo || facet.appliesTo.some((t) => types.has(t));
}

/**
 * The groups that make sense for this set of products: Category only on /shop and search;
 * Size hidden for saree-only sets; Fit only with kurtis; Sleeve and Neck with kurtis or
 * lehengas. Applicability is judged after the Category selection, so /shop?category=saree
 * behaves like the saree collection.
 */
export function applicableFacets(
  items: readonly ListingItem[],
  state: ListingState,
  context: FilterContext,
): FacetDefinition[] {
  const scoped =
    context.includeCategory && state.filters.category.length
      ? items.filter((i) => matchesGroup(i, state, 'category'))
      : items;
  const types = typesIn(scoped);
  const facets = FACETS.filter((facet) => applies(facet, types, context));
  const lead = facets.find((f) => f.id === context.leadGroup);
  return lead ? [lead, ...facets.filter((f) => f !== lead)] : facets;
}

/** Drops selections for groups that do not apply, so they neither filter nor show as chips. */
export function effectiveState(
  items: readonly ListingItem[],
  state: ListingState,
  context: FilterContext,
): ListingState {
  const ids = new Set(applicableFacets(items, state, context).map((f) => f.id));
  const filters = { ...state.filters };
  for (const id of MULTI_FACET_IDS) if (!ids.has(id)) filters[id] = [];
  return {
    ...state,
    filters,
    price: ids.has('price') ? state.price : null,
    discount: ids.has('discount') ? state.discount : null,
    inStock: ids.has('availability') ? state.inStock : false,
  };
}

/* ------------------------------------------------------------------- groups */

function option(
  value: string,
  label: string,
  count: number,
  selected: boolean,
  hex?: string,
): FilterOption {
  return { value, label, count, selected, disabled: count === 0 && !selected, ...(hex && { hex }) };
}

/** First 6 up front; a selected option from the tail is promoted so it is always visible. */
function split(
  type: FilterType,
  options: FilterOption[],
): Pick<FilterGroup, 'options' | 'moreOptions'> {
  if (type === 'size' || options.length <= VISIBLE_OPTIONS) {
    return { options, moreOptions: [] };
  }
  const head = options.slice(0, VISIBLE_OPTIONS);
  const tail = options.slice(VISIBLE_OPTIONS);
  return {
    options: [...head, ...tail.filter((o) => o.selected)],
    moreOptions: tail.filter((o) => !o.selected),
  };
}

function buildOptions(
  facet: FacetDefinition,
  items: readonly ListingItem[],
  state: ListingState,
): FilterOption[] {
  const selected = new Set(selectedValues(state, facet.id));
  // Products that pass every other group: the base for this group's counts.
  const pool = items.filter((item) => matchesAll(item, state, facet.id));

  if (isMultiFacet(facet.id)) {
    const id = facet.id;
    // Values that exist anywhere in the collection (ignoring stock), in vocabulary order.
    const present = new Set(items.flatMap((item) => facetValues(item, id)));
    return facet.values
      .filter((v) => present.has(v.value) || selected.has(v.value))
      .map((v) => {
        const count = pool.filter((item) =>
          facetValues(item, id, state.inStock).includes(v.value),
        ).length;
        return option(v.value, v.label, count, selected.has(v.value), v.hex);
      });
  }

  switch (facet.id) {
    case 'price': {
      const options = facet.values.flatMap((v) => {
        const range = parsePriceParam(v.value);
        if (!range) return [];
        const anyInCollection = items.some((i) => inPriceRange(i.card.price.amount, range));
        if (!anyInCollection && !selected.has(v.value)) return [];
        const count = pool.filter((i) => inPriceRange(i.card.price.amount, range)).length;
        return [option(v.value, v.label, count, selected.has(v.value))];
      });
      return options;
    }
    case 'discount':
      return facet.values.flatMap((v) => {
        const step = Number(v.value);
        const anyInCollection = items.some((i) => (i.card.discountPercent ?? 0) >= step);
        if (!anyInCollection && !selected.has(v.value)) return [];
        const count = pool.filter((i) => (i.card.discountPercent ?? 0) >= step).length;
        return [option(v.value, v.label, count, selected.has(v.value))];
      });
    case 'availability': {
      const count = pool.filter(isAvailable).length;
      return facet.values.map((v) => option(v.value, v.label, count, state.inStock));
    }
    default:
      return [];
  }
}

function priceBounds(items: readonly ListingItem[]) {
  if (items.length === 0) return undefined;
  const prices = items.map((i) => i.card.price.amount);
  return {
    min: Math.floor(Math.min(...prices) / 100) * 100,
    max: Math.ceil(Math.max(...prices) / 100) * 100,
  };
}

/**
 * Filter groups for a set of products (the collection, before filtering) with faceted
 * counts for the current state. Groups with no options are left out.
 */
export function buildFilterGroups(
  items: readonly ListingItem[],
  state: ListingState,
  context: FilterContext,
): FilterGroup[] {
  const facets = applicableFacets(items, state, context);
  const active = effectiveState(items, state, context);

  return facets.flatMap((facet) => {
    const options = buildOptions(facet, items, active);
    if (options.length === 0) return [];
    // A custom (non-preset) price range counts as a selection too.
    const selectedCount = selectedValues(active, facet.id).length;
    const range = facet.id === 'price' ? priceBounds(items) : undefined;
    return [
      {
        id: facet.id,
        label: facet.label,
        type: facet.type,
        param: facet.param,
        ...(facet.appliesTo && { appliesTo: facet.appliesTo }),
        ...split(facet.type, options),
        selectedCount,
        ...(range && { range }),
      },
    ];
  });
}

/* -------------------------------------------------------------- no matches */

/**
 * For an empty result: try removing each selected value on its own and return the one that
 * brings back the most products (first in group order on a tie). Null when nothing is
 * selected or no single removal helps.
 */
export function bestRemoval(
  items: readonly ListingItem[],
  state: ListingState,
  groups: FilterGroup[],
): { chip: ActiveFilterChip; total: number } | null {
  let best: { chip: ActiveFilterChip; total: number } | null = null;
  for (const chip of activeFilterChips(state, groups)) {
    const total = applyFilters(items, toggleValue(state, chip.group, chip.value)).length;
    if (total > 0 && (!best || total > best.total)) best = { chip, total };
  }
  return best;
}
