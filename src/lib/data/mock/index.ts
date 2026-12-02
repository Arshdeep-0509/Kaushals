import {
  applyFilters,
  bestRemoval,
  buildFilterGroups,
  effectiveState,
  type FilterContext,
  type ListingItem,
} from '@/lib/listing/filters';
import { paginate } from '@/lib/listing/pagination';
import { sortItems } from '@/lib/listing/sort';
import { activeFilterChips } from '@/lib/listing/state';
import type { Collection, Product } from '@/lib/types';

import { ROUTES } from '@/lib/constants';

import { toCardData } from '../mappers';
import type { DataProvider } from '../provider';
import { mockCollections, publicCollection, type MockCollection } from './collections';
import { mockHome } from './home';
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

function searchHaystack(p: MockProduct) {
  return [
    p.title,
    p.handle.replace(/-/g, ' '),
    p.productType,
    ...p.tags.map((t) => t.replace(/-/g, ' ')),
    ...p.swatches.map((s) => s.name),
    p.meta.fabric,
    p.meta.workType,
    p.meta.occasion,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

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

  async getProductHandles() {
    return mockProducts.map((p) => p.handle);
  },

  async searchProducts(query) {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return [];
    return mockProducts
      .filter((p) => {
        const haystack = searchHaystack(p);
        return terms.every((term) => haystack.includes(term));
      })
      .map(toCardData);
  },
};
