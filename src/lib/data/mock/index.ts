import {
  applyFilters,
  bestRemoval,
  buildFilterGroups,
  effectiveState,
  type FilterContext,
  type ListingItem,
} from '@/lib/listing/filters';
import { paginate } from '@/lib/listing/pagination';
import { FABRICS, OCCASIONS, PRODUCT_TYPES, WORK_TYPES } from '@/lib/listing/facets';
import { sortItems } from '@/lib/listing/sort';
import { activeFilterChips } from '@/lib/listing/state';
import { completeQuery, createSearchIndex, textMatches, type Phrase } from '@/lib/search/engine';
import { productColours } from '@/lib/design-tokens';
import type { Collection, Product, WishlistItem } from '@/lib/types';

import { ROUTES, SEARCH_SUGGESTIONS } from '@/lib/constants';

import { toCardData } from '../mappers';
import type { DataProvider } from '../provider';
import { mockCollections, publicCollection, type MockCollection } from './collections';
import {
  createMockAddress,
  deleteMockAddress,
  getMockCustomer,
  getMockOrders,
  mockOrdersFor,
  setMockDefaultAddress,
  updateMockAddress,
  updateMockCustomer,
} from './customer';
import { mockHome } from './home';
import { mockPages } from './pages';
import { mockProducts, type MockProduct } from './products';
import { mockSizeCharts } from './size-charts';

/*
 * In-memory implementation of the DataProvider contract. Imported only by
 * src/lib/data/index.ts; ESLint blocks imports from anywhere else.
 */

function toProduct({ salesRank: _salesRank, ...product }: MockProduct): Product {
  return product;
}

/** Built once: each product with its card data, as the listing engine expects. */
const items: (ListingItem & { source: MockProduct })[] = mockProducts.map((source) => ({
  source,
  product: toProduct(source),
  card: toCardData(source),
  salesRank: source.salesRank,
}));

const byHandle = new Map(mockCollections.map((c) => [c.handle, c]));

const itemsByHandle = new Map(items.map((item) => [item.source.handle, item]));

const variantsById = new Map(
  mockProducts.flatMap((p) =>
    p.variants.map((variant) => [
      variant.id,
      {
        variant,
        product: { handle: p.handle, title: p.title, productType: p.productType },
        sizes: p.variants
          .filter((v) => v.colour === variant.colour)
          .map((v) => ({ size: v.size, variantId: v.id, available: v.available })),
      },
    ]),
  ),
);

const RELATED_COUNT = 8;

const occasionsOf = (p: MockProduct) => (p.meta.occasion ?? '').split(', ').filter(Boolean);

/** Shared colours + shared occasions between two products. */
function overlap(a: MockProduct, b: MockProduct): number {
  const colours = new Set(a.swatches.map((s) => s.name));
  const occasions = new Set(occasionsOf(a));
  return (
    b.swatches.filter((s) => colours.has(s.name)).length +
    occasionsOf(b).filter((o) => occasions.has(o)).length
  );
}
const COMPLEMENTARY_COUNT = 4;

function childrenOf(handle: string): MockCollection[] {
  return mockCollections.filter((c) => c.parent === handle);
}

const publicList = (list: MockCollection[]): Collection[] => list.map(publicCollection);

/* ---------------------------------------------------------------------- Search */

/**
 * Searchable fields. Mock titles are placeholders ("[Product name]"), so the handle's words
 * ("kurti ivory chanderi") stand in for a real title.
 */
const searchIndex = createSearchIndex(
  items,
  ({ source: p }) => ({
    title: `${p.title} ${p.handle.replace(/-d+$/, '').replace(/-/g, ' ')}`,
    productType: p.productType,
    attributes: [
      ...p.tags,
      ...p.swatches.map((s) => s.name),
      p.meta.fabric ?? '',
      p.meta.occasion ?? '',
      p.meta.workType ?? '',
    ],
  }),
  (item) => item.salesRank,
);

/**
 * Completion candidates: the curated SEARCH_SUGGESTIONS plus "<attribute> <type>" phrases
 * from the catalogue vocabulary, each with how many products it finds. Phrases that find
 * nothing are dropped, so a suggestion never leads to an empty page.
 */
const phrases: Phrase[] = (() => {
  const types = PRODUCT_TYPES.map((t) => t.toLowerCase());
  const attributes = [...Object.keys(productColours), ...FABRICS, ...OCCASIONS, ...WORK_TYPES];
  const texts = [
    ...SEARCH_SUGGESTIONS,
    ...types,
    ...types.flatMap((type) => attributes.map((a) => `${a.toLowerCase()} ${type}`)),
  ];
  return [...new Set(texts)]
    .map((text) => ({ text, count: searchIndex.search(text).length }))
    .filter((phrase) => phrase.count > 0);
})();

const PREDICTIVE = { suggestions: 4, collections: 3, products: 6 } as const;

/**
 * Saved wishlists by customer id (in memory, so they reset when the server restarts).
 * Shopify keeps each one in the customer metafield custom.wishlist.
 */
const accountWishlists = new Map<string, WishlistItem[]>();

export const mockProvider: DataProvider = {
  async getHomeContent() {
    return mockHome;
  },

  async getCollections() {
    return publicList(mockCollections);
  },

  async getCollection(handle, state, options = {}) {
    const collection = byHandle.get(handle);
    if (!collection) return null;

    // A sub-collection chip only counts if it is a child of this collection.
    const sub = state.sub ? childrenOf(handle).find((c) => c.handle === state.sub) : undefined;
    const base = items.filter(
      (item) => collection.match(item.source) && (!sub || sub.match(item.source)),
    );

    const { listing } = collection;
    const context: FilterContext = {
      includeCategory: handle === 'all',
      leadGroup: listing.leadFilter,
      hiddenGroups: listing.hiddenFilters,
    };
    const applied = { ...effectiveState(base, state, context), sub: sub?.handle ?? null };
    const filterGroups = buildFilterGroups(base, applied, context);
    const matching = sortItems(applyFilters(base, applied), applied.sort);
    const page = paginate(matching, {
      first: options.first,
      after: options.after,
      page: applied.page,
    });

    return {
      collection: publicCollection(collection),
      products: page.items.map((item) =>
        // A collection badge (New Arrivals: "New") replaces Sale/New, never "Sold out".
        listing.badge && item.card.badge !== 'Sold out'
          ? { ...item.card, badge: listing.badge }
          : item.card,
      ),
      total: matching.length,
      filterGroups,
      appliedChips: activeFilterChips(applied, filterGroups),
      state: applied,
      pageInfo: page.pageInfo,
      maxDiscountPercent: Math.max(0, ...base.map((i) => i.card.discountPercent ?? 0)) || null,
      suggestion: matching.length === 0 ? bestRemoval(base, applied, filterGroups) : null,
    };
  },

  async getCollectionNeighbours(handle) {
    const current = byHandle.get(handle);
    if (!current) return null;
    const parent = current.parent ? byHandle.get(current.parent) : undefined;
    return {
      current: publicCollection(current),
      parent: parent ? publicCollection(parent) : null,
      children: publicList(childrenOf(handle)),
      siblings: parent
        ? publicList(childrenOf(parent.handle).filter((c) => c.handle !== handle))
        : [],
    };
  },

  async getProduct(handle) {
    const source = mockProducts.find((p) => p.handle === handle);
    if (!source) return null;
    const product = toProduct(source);
    const category = byHandle.get(source.productType.toLowerCase());
    const occasions = (source.meta.occasion ?? '').split(', ');
    const byRank = [...mockProducts].sort((a, b) => a.salesRank - b.salesRank);

    return {
      ...product,
      breadcrumbs: [
        { label: 'Home', href: ROUTES.home },
        ...(category ? [{ label: category.title, href: ROUTES.collection(category.handle) }] : []),
        { label: product.title, href: ROUTES.product(product.handle) },
      ],
      // Same type; most shared colours + occasions first, best sellers breaking ties.
      related: byRank
        .filter((p) => p.productType === source.productType && p.handle !== handle)
        .map((p) => ({ p, score: overlap(source, p) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, RELATED_COUNT)
        .map(({ p }) => p.handle),
      complementary: byRank
        .filter(
          (p) =>
            p.productType !== source.productType &&
            (p.meta.occasion ?? '').split(', ').some((o) => occasions.includes(o)),
        )
        .slice(0, COMPLEMENTARY_COUNT)
        .map((p) => p.handle),
    };
  },

  async getCardsByHandles(handles) {
    return handles.flatMap((handle) => {
      const item = itemsByHandle.get(handle);
      return item ? [item.card] : [];
    });
  },

  async getVariants(ids) {
    return ids.flatMap((id) => {
      const found = variantsById.get(id);
      return found ? [found] : [];
    });
  },

  async getSizeChart(productType) {
    return mockSizeCharts[productType] ?? null;
  },

  async getPage(handle) {
    return mockPages.find((page) => page.handle === handle) ?? null;
  },

  async getProductHandles() {
    return mockProducts.map((p) => p.handle);
  },

  async searchProducts(query, state, options = {}) {
    const matches = searchIndex.search(query);
    const context: FilterContext = { includeCategory: true };
    const applied = { ...effectiveState(matches, state, context), sub: null };
    const filterGroups = buildFilterGroups(matches, applied, context);
    const filtered = applyFilters(matches, applied);
    // "Recommended" on search means relevance: keep the engine's order.
    const sorted = applied.sort === 'recommended' ? filtered : sortItems(filtered, applied.sort);
    const page = paginate(sorted, {
      first: options.first,
      after: options.after,
      page: applied.page,
    });

    return {
      query,
      matchCount: matches.length,
      products: page.items.map((item) => item.card),
      total: sorted.length,
      filterGroups,
      appliedChips: activeFilterChips(applied, filterGroups),
      state: applied,
      pageInfo: page.pageInfo,
      suggestion: sorted.length === 0 ? bestRemoval(matches, applied, filterGroups) : null,
    };
  },

  async getRecommendationsFor(handles, limit) {
    const saved = handles.flatMap((h) => {
      const item = itemsByHandle.get(h);
      return item ? [item.source] : [];
    });
    if (saved.length === 0) return [];
    const types = new Set(saved.map((p) => p.productType));
    const occasions = new Set(saved.flatMap(occasionsOf));
    const exclude = new Set(handles);
    return items
      .filter((item) => !exclude.has(item.source.handle))
      .map((item) => ({
        item,
        // Same type counts most, then each shared occasion.
        score:
          (types.has(item.source.productType) ? 2 : 0) +
          occasionsOf(item.source).filter((o) => occasions.has(o)).length,
      }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || a.item.salesRank - b.item.salesRank)
      .slice(0, limit)
      .map(({ item }) => item.card);
  },

  async getCustomer({ session }) {
    return getMockCustomer(session);
  },

  async updateCustomer({ session }, input) {
    return updateMockCustomer(session, input);
  },

  async createAddress({ session }, input, makeDefault) {
    return createMockAddress(session, input, makeDefault);
  },

  async updateAddress({ session }, id, input, makeDefault) {
    return updateMockAddress(session, id, input, makeDefault);
  },

  async deleteAddress({ session }, id) {
    return deleteMockAddress(session, id);
  },

  async setDefaultAddress({ session }, id) {
    return setMockDefaultAddress(session, id);
  },

  async getOrders(context, query) {
    return getMockOrders(context, query);
  },

  async getOrder(context, id) {
    return mockOrdersFor(context).find((order) => order.id === id) ?? null;
  },

  async loadWishlist(customerId) {
    return accountWishlists.get(customerId) ?? null;
  },

  async syncWishlist(customerId, items) {
    // Only products that exist, like the metafield of handles would hold.
    const kept = items.filter((item) => itemsByHandle.has(item.handle));
    accountWishlists.set(customerId, kept);
    return kept;
  },

  async predictiveSearch(query) {
    const matches = searchIndex.search(query);
    const matching = new Set(matches.map((item) => item.source.handle));
    const countIn = (c: MockCollection) =>
      mockProducts.filter((p) => matching.has(p.handle) && c.match(p)).length;

    // Collections named like the query first, then curated ones holding the most matches.
    const named = mockCollections.filter((c) => c.kind !== 'root' && textMatches(query, c.title));
    const curated = mockCollections
      .filter((c) => c.kind === 'curated' && !named.includes(c))
      .map((c) => ({ c, count: countIn(c) }))
      .filter(({ count }) => count > 0)
      .sort((a, b) => b.count - a.count)
      .map(({ c }) => c);

    return {
      query,
      suggestions: completeQuery(query, phrases, PREDICTIVE.suggestions),
      collections: publicList([...named, ...curated].slice(0, PREDICTIVE.collections)),
      products: matches.slice(0, PREDICTIVE.products).map((item) => item.card),
    };
  },
};
