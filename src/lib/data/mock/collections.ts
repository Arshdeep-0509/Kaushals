import type { Collection } from '@/lib/types';

import {
  BESTSELLER_RANK,
  CATALOG_DATE,
  NEW_ARRIVAL_DAYS,
  mockProducts,
  type MockProduct,
} from './products';

type CollectionSeed = Omit<Collection, 'productCount' | 'image' | 'banner' | 'listing'> & {
  listing?: Collection['listing'];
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
    seo: {
      description:
        "Browse every Kaushal's piece in one place: indo-western kurtis, lehengas and sarees. Filter by colour, size, fabric, occasion and price.",
    },
    parent: null,
    kind: 'root',
    imageLabel: 'All Products · 4:5',
    match: () => true,
  },
  {
    handle: 'kurti',
    title: 'Kurti',
    description: '[Collection description for kurtis.]',
    seo: {
      description:
        'Indo-western kurtis for work, weekends and festive days, in cotton, linen, chanderi and silk. Filter by colour, size and fabric to find yours.',
    },
    parent: 'all',
    kind: 'category',
    imageLabel: 'Kurti · 4:5',
    match: (p) => p.productType === 'Kurti',
  },
  {
    handle: 'lehenga',
    title: 'Lehenga',
    description: '[Collection description for lehengas.]',
    seo: {
      description:
        'Lehengas for weddings and festive evenings, in silk, velvet, organza and georgette. Filter by colour, size, fabric and price to find yours.',
    },
    parent: 'all',
    kind: 'category',
    imageLabel: 'Lehenga · 4:5',
    match: (p) => p.productType === 'Lehenga',
  },
  {
    handle: 'saree',
    title: 'Saree',
    description: '[Collection description for sarees.]',
    seo: {
      description:
        'Sarees for everyday, festive and wedding wear, from easy cotton and linen to silk and organza. Filter by colour, fabric, occasion and price.',
    },
    parent: 'all',
    kind: 'category',
    imageLabel: 'Saree · 4:5',
    match: (p) => p.productType === 'Saree',
  },
  {
    handle: 'new-arrivals',
    title: 'New Arrivals',
    description: '[Collection description for new arrivals.]',
    seo: {
      description:
        "The newest kurtis, lehengas and sarees at Kaushal's. See the latest indo-western pieces and find your colour and size.",
    },
    parent: 'all',
    kind: 'curated',
    listing: { defaultSort: 'new', badge: 'New' },
    imageLabel: 'New Arrivals · 4:5',
    match: (p) => p.createdAt >= NEW_SINCE,
  },
  {
    handle: 'bestsellers',
    title: 'Bestsellers',
    description: '[Collection description for bestsellers.]',
    seo: {
      description:
        "The kurtis, lehengas and sarees our customers choose most. Shop Kaushal's bestselling indo-western pieces by colour, size and fabric.",
    },
    parent: 'all',
    kind: 'curated',
    listing: { defaultSort: 'bestselling' },
    imageLabel: 'Bestsellers · 4:5',
    match: (p) => p.salesRank <= BESTSELLER_RANK,
  },
  {
    handle: 'sale',
    title: 'Sale',
    description: '[Collection description for the sale.]',
    seo: {
      description:
        "Kurtis, lehengas and sarees at reduced prices. Shop the Kaushal's sale by discount, colour, size and fabric.",
    },
    parent: 'all',
    kind: 'curated',
    listing: { defaultSort: 'discount', leadFilter: 'discount' },
    imageLabel: 'Sale · 4:5',
    match: (p) => p.variants.some((v) => v.compareAtPrice !== null),
  },
  {
    handle: 'everyday',
    title: 'Everyday',
    description: '[Occasion description — everyday.]',
    seo: {
      description:
        "Easy kurtis and sarees for every day, in cotton, linen and chanderi. Shop Kaushal's everyday edit by colour, size and fabric.",
    },
    parent: 'all',
    kind: 'occasion',
    listing: { eyebrow: 'Shop by occasion', hiddenFilters: ['occasion'] },
    imageLabel: 'Occasion · Everyday · 4:5',
    match: hasOccasion('Everyday'),
  },
  {
    handle: 'festive',
    title: 'Festive',
    description: '[Occasion description — festive.]',
    seo: {
      description:
        "Kurtis, lehengas and sarees for festive days, with zari, mirror work and embroidery. Shop Kaushal's festive edit by colour and size.",
    },
    parent: 'all',
    kind: 'occasion',
    listing: { eyebrow: 'Shop by occasion', hiddenFilters: ['occasion'] },
    imageLabel: 'Occasion · Festive · 4:5',
    match: hasOccasion('Festive'),
  },
  {
    handle: 'wedding',
    title: 'Wedding',
    description: '[Occasion description — wedding.]',
    seo: {
      description:
        "Lehengas, sarees and kurtis for weddings, in silk, velvet and organza. Shop Kaushal's wedding edit for the day itself and every event around it.",
    },
    parent: 'all',
    kind: 'occasion',
    listing: { eyebrow: 'Shop by occasion', hiddenFilters: ['occasion'] },
    imageLabel: 'Occasion · Wedding · 4:5',
    match: hasOccasion('Wedding'),
  },
  {
    handle: 'work',
    title: 'Work',
    description: '[Occasion description — work.]',
    seo: {
      description:
        "Polished kurtis and sarees for work, in linen, cotton and chanderi. Shop Kaushal's workwear edit by colour, size and fabric.",
    },
    parent: 'all',
    kind: 'occasion',
    listing: { eyebrow: 'Shop by occasion', hiddenFilters: ['occasion'] },
    imageLabel: 'Occasion · Work · 4:5',
    match: hasOccasion('Work'),
  },
  {
    handle: 'kurti-sets',
    title: 'Kurti Sets',
    description: '[Collection description for kurti sets.]',
    seo: {
      description:
        "Kurti sets from Kaushal's, in cotton, chanderi and silk. Shop indo-western sets by colour, size and occasion.",
    },
    parent: 'kurti',
    kind: 'sub',
    imageLabel: 'Kurti Sets · 4:5',
    match: hasTag('kurti-set'),
  },
  {
    handle: 'co-ords',
    title: 'Co-ords',
    description: '[Collection description for co-ords.]',
    seo: {
      description:
        "Indo-western co-ords from Kaushal's, in cotton, linen and georgette. Shop matching sets by colour, size and occasion.",
    },
    parent: 'kurti',
    kind: 'sub',
    imageLabel: 'Co-ords · 4:5',
    match: hasTag('co-ord'),
  },
];

export type MockCollection = Collection & { match: CollectionSeed['match'] };

export const mockCollections: MockCollection[] = seeds.map(({ imageLabel, ...seed }) => ({
  ...seed,
  listing: seed.listing ?? {},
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
