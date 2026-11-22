import type { Collection } from '@/lib/types';

import {
  BESTSELLER_RANK,
  CATALOG_DATE,
  NEW_ARRIVAL_DAYS,
  mockProducts,
  type MockProduct,
} from './products';

type CollectionSeed = Omit<Collection, 'productCount' | 'image' | 'banner'> & {
  imageLabel: string;
  /** Which products belong to the collection. Shopify uses smart-collection rules. */
  match: (product: MockProduct) => boolean;
};

const hasTag = (tag: string) => (p: MockProduct) => p.tags.includes(tag);
const hasOccasion = (occasion: string) => (p: MockProduct) =>
  (p.meta.occasion ?? '').split(', ').includes(occasion);

const NEW_SINCE = new Date(CATALOG_DATE - NEW_ARRIVAL_DAYS * 86_400_000).toISOString();

const seeds: CollectionSeed[] = [
  {
    handle: 'all',
    title: 'All Products',
    description: '[Collection description — all kurtis, lehengas and sarees.]',
    parent: null,
    imageLabel: 'All Products · 4:5',
    match: () => true,
  },
  {
    handle: 'kurti',
    title: 'Kurti',
    description: '[Collection description for kurtis.]',
    parent: 'all',
    imageLabel: 'Kurti · 4:5',
    match: (p) => p.productType === 'Kurti',
  },
  {
    handle: 'lehenga',
    title: 'Lehenga',
    description: '[Collection description for lehengas.]',
    parent: 'all',
    imageLabel: 'Lehenga · 4:5',
    match: (p) => p.productType === 'Lehenga',
  },
  {
    handle: 'saree',
    title: 'Saree',
    description: '[Collection description for sarees.]',
    parent: 'all',
    imageLabel: 'Saree · 4:5',
    match: (p) => p.productType === 'Saree',
  },
  {
    handle: 'new-arrivals',
    title: 'New Arrivals',
    description: '[Collection description for new arrivals.]',
    parent: 'all',
    imageLabel: 'New Arrivals · 4:5',
    match: (p) => p.createdAt >= NEW_SINCE,
  },
  {
    handle: 'bestsellers',
    title: 'Bestsellers',
    description: '[Collection description for bestsellers.]',
    parent: 'all',
    imageLabel: 'Bestsellers · 4:5',
    match: (p) => p.salesRank <= BESTSELLER_RANK,
  },
  {
    handle: 'sale',
    title: 'Sale',
    description: '[Collection description for the sale.]',
    parent: 'all',
    imageLabel: 'Sale · 4:5',
    match: (p) => p.variants.some((v) => v.compareAtPrice !== null),
  },
  {
    handle: 'everyday',
    title: 'Everyday',
    description: '[Occasion description — everyday.]',
    parent: 'all',
    imageLabel: 'Occasion · Everyday · 4:5',
    match: hasOccasion('Everyday'),
  },
  {
    handle: 'festive',
    title: 'Festive',
    description: '[Occasion description — festive.]',
    parent: 'all',
    imageLabel: 'Occasion · Festive · 4:5',
    match: hasOccasion('Festive'),
  },
  {
    handle: 'wedding',
    title: 'Wedding',
    description: '[Occasion description — wedding.]',
    parent: 'all',
    imageLabel: 'Occasion · Wedding · 4:5',
    match: hasOccasion('Wedding'),
  },
  {
    handle: 'work',
    title: 'Work',
    description: '[Occasion description — work.]',
    parent: 'all',
    imageLabel: 'Occasion · Work · 4:5',
    match: hasOccasion('Work'),
  },
  {
    handle: 'kurti-sets',
    title: 'Kurti Sets',
    description: '[Collection description for kurti sets.]',
    parent: 'kurti',
    imageLabel: 'Kurti Sets · 4:5',
    match: hasTag('kurti-set'),
  },
  {
    handle: 'co-ords',
    title: 'Co-ords',
    description: '[Collection description for co-ords.]',
    parent: 'kurti',
    imageLabel: 'Co-ords · 4:5',
    match: hasTag('co-ord'),
  },
];

export type MockCollection = Collection & { match: CollectionSeed['match'] };

export const mockCollections: MockCollection[] = seeds.map(({ imageLabel, ...seed }) => ({
  ...seed,
  image: { url: null, alt: seed.title, width: 1200, height: 1500, label: imageLabel },
  banner: {
    url: null,
    alt: `${seed.title} banner`,
    width: 1440,
    height: 220,
    label: 'Collection banner · 1440×220',
  },
  productCount: mockProducts.filter(seed.match).length,
}));

/** Strips the matcher so callers receive a plain Collection. */
export function publicCollection({ match: _match, ...collection }: MockCollection): Collection {
  return collection;
}
