import type { CollectionFilters, CollectionSort, Product } from '@/lib/types';

import { toCardData } from '../mappers';
import { DEFAULT_PAGE_SIZE, type DataProvider } from '../provider';
import { mockCollections, publicCollection } from './collections';
import { mockHome } from './home';
import { mockProducts, type MockProduct } from './products';

/*
 * In-memory implementation of the DataProvider contract. Imported only by
 * src/lib/data/index.ts; ESLint blocks imports from anywhere else.
 */

function toProduct({ addedOn: _addedOn, ...product }: MockProduct): Product {
  return product;
}

function minPrice(product: MockProduct) {
  return Math.min(...product.variants.map((v) => v.price.amount));
}

function applyFilters(products: MockProduct[], filters: CollectionFilters = {}) {
  return products.filter((p) => {
    const variants = filters.inStockOnly ? p.variants.filter((v) => v.available) : p.variants;
    if (variants.length === 0) return false;
    if (filters.productTypes?.length && !filters.productTypes.includes(p.productType)) {
      return false;
    }
    if (filters.sizes?.length && !variants.some((v) => filters.sizes?.includes(v.size))) {
      return false;
    }
    if (filters.colours?.length && !variants.some((v) => filters.colours?.includes(v.colour))) {
      return false;
    }
    const price = minPrice(p);
    if (filters.minPrice !== undefined && price < filters.minPrice) return false;
    if (filters.maxPrice !== undefined && price > filters.maxPrice) return false;
    return true;
  });
}

function applySort(products: MockProduct[], sort: CollectionSort = 'featured') {
  const sorted = [...products];
  switch (sort) {
    case 'newest':
      return sorted.sort((a, b) => b.addedOn.localeCompare(a.addedOn));
    case 'price-asc':
      return sorted.sort((a, b) => minPrice(a) - minPrice(b));
    case 'price-desc':
      return sorted.sort((a, b) => minPrice(b) - minPrice(a));
    case 'featured':
      return sorted;
  }
}

function searchHaystack(p: MockProduct) {
  return [
    p.title,
    p.handle.replace(/-/g, ' '),
    p.productType,
    ...p.tags.map((t) => t.replace('occasion:', '')),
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
    return mockCollections.map(publicCollection);
  },

  async getCollection(handle, query = {}) {
    const collection = mockCollections.find((c) => c.handle === handle);
    if (!collection) return null;

    const matching = applySort(
      applyFilters(mockProducts.filter(collection.match), query.filters),
      query.sort,
    );
    const first = query.first ?? DEFAULT_PAGE_SIZE;
    const start = query.after ? Number.parseInt(query.after, 10) || 0 : 0;
    const page = matching.slice(start, start + first);
    const end = start + page.length;

    return {
      collection: publicCollection(collection),
      products: page.map(toCardData),
      pageInfo: {
        hasNextPage: end < matching.length,
        endCursor: page.length ? String(end) : null,
      },
    };
  },

  async getProduct(handle) {
    const product = mockProducts.find((p) => p.handle === handle);
    return product ? toProduct(product) : null;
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
