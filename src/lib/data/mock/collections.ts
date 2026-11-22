import type { Collection } from '@/lib/types';

import { mockProducts, type MockProduct } from './products';

type CollectionSeed = Omit<Collection, 'productCount' | 'image'> & {
  imageLabel: string;
  /** Which products belong to the collection. Shopify uses smart-collection rules. */
  match: (product: MockProduct) => boolean;
};

const hasTag = (tag: string) => (p: MockProduct) => p.tags.includes(tag);

const seeds: CollectionSeed[] = [
  {
    handle: 'all',
    title: 'All Products',
    description: '[Collection description — all kurtis, lehengas and sarees.]',
    imageLabel: 'All Products · 4:5',
    match: () => true,
  },
  {
    handle: 'kurti',
    title: 'Kurti',
    description: '[Collection description for kurtis.]',
    imageLabel: 'Kurti · 4:5',
    match: (p) => p.productType === 'Kurti',
  },
  {
    handle: 'lehenga',
    title: 'Lehenga',
    description: '[Collection description for lehengas.]',
    imageLabel: 'Lehenga · 4:5',
    match: (p) => p.productType === 'Lehenga',
  },
  {
    handle: 'saree',
    title: 'Saree',
    description: '[Collection description for sarees.]',
    imageLabel: 'Saree · 4:5',
    match: (p) => p.productType === 'Saree',
  },
  {
    handle: 'new-arrivals',
    title: 'New Arrivals',
    description: '[Collection description for new arrivals.]',
    imageLabel: 'New Arrivals · 4:5',
    match: hasTag('new'),
  },
  {
    handle: 'bestsellers',
    title: 'Bestsellers',
    description: '[Collection description for bestsellers.]',
    imageLabel: 'Bestsellers · 4:5',
    match: hasTag('bestseller'),
  },
  {
    handle: 'sale',
    title: 'Sale',
    description: '[Collection description for the sale.]',
    imageLabel: 'Sale · 4:5',
    match: (p) => p.variants.some((v) => v.compareAtPrice !== null),
  },
  {
    handle: 'everyday',
    title: 'Everyday',
    description: '[Occasion description — everyday.]',
    imageLabel: 'Occasion · Everyday · 4:5',
    match: hasTag('occasion:everyday'),
  },
  {
    handle: 'festive',
    title: 'Festive',
    description: '[Occasion description — festive.]',
    imageLabel: 'Occasion · Festive · 4:5',
    match: hasTag('occasion:festive'),
  },
  {
    handle: 'wedding',
    title: 'Wedding',
    description: '[Occasion description — wedding.]',
    imageLabel: 'Occasion · Wedding · 4:5',
    match: hasTag('occasion:wedding'),
  },
  {
    handle: 'work',
    title: 'Work',
    description: '[Occasion description — work.]',
    imageLabel: 'Occasion · Work · 4:5',
    match: hasTag('occasion:work'),
  },
];

export type MockCollection = Collection & { match: CollectionSeed['match'] };

export const mockCollections: MockCollection[] = seeds.map(({ imageLabel, ...seed }) => ({
  ...seed,
  image: { url: null, alt: seed.title, width: 1200, height: 1500, label: imageLabel },
  productCount: mockProducts.filter(seed.match).length,
}));

/** Strips the matcher so callers receive a plain Collection. */
export function publicCollection({ match: _match, ...collection }: MockCollection): Collection {
  return collection;
}
