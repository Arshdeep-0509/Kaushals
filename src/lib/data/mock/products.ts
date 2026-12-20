import { productColours, type ProductColour } from '@/lib/design-tokens';
import type { Fabric, Fit, Neck, Occasion, Sleeve, WorkType } from '@/lib/listing/facets';
import type { Image, Product, ProductBadge, ProductMeta, ProductType, Variant } from '@/lib/types';

/*
 * 48 mock products (18 Kurti, 15 Lehenga, 15 Saree) in the exact shape the Shopify mapper
 * will produce. Titles are placeholders; handles are realistic. Every image is a labelled
 * placeholder (url: null). Facet values (fabric, sleeve, fit, neck, work, occasion) use the
 * listing vocabulary in src/lib/listing/facets.ts so every filter has results.
 *
 * Dates are relative to a fixed CATALOG_DATE, not the clock, so builds are reproducible
 * and caching is safe. `salesRank` stands in for Shopify's BEST_SELLING order.
 */

/** "Today" for the mock catalogue. New Arrivals = created within 30 days of this. */
export const CATALOG_DATE = Date.UTC(2026, 10, 22);
const DAY_MS = 86_400_000;
export const NEW_ARRIVAL_DAYS = 30;
export const BESTSELLER_RANK = 12;

const APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const SAREE_SIZES = ['Free size'];

type Facets = {
  fabric: Fabric;
  occasion: Occasion[];
  workType: WorkType;
  sleeve?: Sleeve;
  fit?: Fit;
  neck?: Neck;
};

type ProductSeed = Facets & {
  handle: string;
  type: ProductType;
  price: number;
  compareAtPrice?: number;
  colours: ProductColour[];
  /** Days before CATALOG_DATE the product was created (0–119). */
  daysAgo: number;
  /** 1–48, unique. 1 = best selling. */
  rank: number;
  /** Sizes sold out in every colour. */
  soldOutSizes?: string[];
  /** Colours sold out in every size (sarees: the colourway). */
  soldOutColours?: ProductColour[];
  /** Whole product sold out. */
  soldOut?: boolean;
  /** Extra tags, e.g. sub-collections: kurti-set, co-ord. */
  tags?: string[];
};

/** Shots per colour, in gallery order. */
export const PRODUCT_VIEWS = ['Front', 'Back', 'Detail', 'Side', 'Model'] as const;

/** What a piece is, from its attributes: names are still placeholders. "Ivory Chanderi Kurti" */
const pieceName = (seed: ProductSeed, colour = seed.colours[0]!) =>
  `${colour} ${seed.fabric} ${seed.type}`;

const WORK_PHRASE: Record<string, string> = {
  Zari: 'with zari work',
  Embroidery: 'with embroidery',
  'Mirror work': 'with mirror work',
  Print: 'in a print',
  Plain: 'in a plain finish',
};

function seoFor(seed: ProductSeed) {
  const occasions = seed.occasion.map((o) => o.toLowerCase()).join(' and ');
  return {
    title: pieceName(seed),
    description: `${pieceName(seed)} ${WORK_PHRASE[seed.workType]}, for ${occasions} wear. See colours, sizes, fabric and care, and order online from Kaushal's.`,
  };
}

function placeholderImage(seed: ProductSeed, colour: ProductColour, view: string): Image {
  return {
    url: null,
    alt: `${pieceName(seed, colour)}, ${view.toLowerCase()} view`,
    width: 1200,
    height: 1600,
    label: `${colour} · ${view} · 3:4`,
    colour,
  };
}

function code(value: string) {
  return value
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 3)
    .toUpperCase();
}

/** Deterministic stock count so builds are reproducible. */
function stockFor(index: number) {
  return 2 + ((index * 7) % 11);
}

const DEFAULT_META: Record<ProductType, ProductMeta> = {
  Kurti: { care: 'Dry clean only' },
  Lehenga: {
    setContents: 'Lehenga, blouse, dupatta',
    blouseIncluded: 'Yes (unstitched)',
    care: 'Dry clean only',
  },
  Saree: {
    sareeLength: '5.5 m',
    blouseIncluded: 'Yes (unstitched)',
    care: 'Dry clean only',
  },
};

function buildProduct(seed: ProductSeed, index: number): MockProduct {
  const sizes = seed.type === 'Saree' ? SAREE_SIZES : APPAREL_SIZES;
  const number = String(index + 1).padStart(2, '0');

  const images = seed.colours.flatMap((colour) =>
    PRODUCT_VIEWS.map((view) => placeholderImage(seed, colour, view)),
  );
  const frontOf = (colour: string) => images.find((i) => i.colour === colour);

  const variants: Variant[] = seed.colours.flatMap((colour) =>
    sizes.map((size, sizeIndex) => {
      const soldOut =
        seed.soldOut ||
        seed.soldOutSizes?.includes(size) ||
        seed.soldOutColours?.includes(colour) ||
        false;
      return {
        id: `gid://shopify/ProductVariant/mock-${seed.handle}-${code(colour)}-${code(size)}`,
        sku: `KSH-${code(seed.type)}-${number}-${code(colour)}-${code(size)}`,
        title: `${size} / ${colour}`,
        size,
        colour,
        price: { amount: seed.price, currencyCode: 'INR' },
        compareAtPrice: seed.compareAtPrice
          ? { amount: seed.compareAtPrice, currencyCode: 'INR' }
          : null,
        available: !soldOut,
        quantityAvailable: soldOut ? 0 : stockFor(index + sizeIndex),
        image: frontOf(colour),
      } satisfies Variant;
    }),
  );

  const isNew = seed.daysAgo <= NEW_ARRIVAL_DAYS;
  const tags = [
    ...(isNew ? ['new-arrival'] : []),
    ...(seed.rank <= BESTSELLER_RANK ? ['bestseller'] : []),
    ...(seed.tags ?? []),
  ];

  const available = variants.some((v) => v.available);
  const badge: ProductBadge | undefined = !available
    ? 'Sold out'
    : seed.compareAtPrice
      ? 'Sale'
      : isNew
        ? 'New'
        : undefined;

  const meta: ProductMeta = {
    ...DEFAULT_META[seed.type],
    fabric: seed.fabric,
    occasion: seed.occasion.join(', '),
    workType: seed.workType,
    ...(seed.sleeve && { sleeve: seed.sleeve }),
    ...(seed.fit && { fit: seed.fit }),
    ...(seed.neck && { neckType: seed.neck }),
    // Vary the saree specs so the Saree length and Blouse included filters have a choice.
    ...(seed.type === 'Saree' && {
      sareeLength: index % 3 === 0 ? '6.3 m' : '5.5 m',
      blouseIncluded: index % 4 === 1 ? 'No' : 'Yes (unstitched)',
    }),
  };

  return {
    id: `gid://shopify/Product/mock-${seed.handle}`,
    handle: seed.handle,
    title: '[Product name]',
    descriptionHtml:
      '<p>[Product description — two or three sentences on the fabric, the handwork and how to wear it.]</p>',
    vendor: "Kaushal's",
    productType: seed.type,
    tags,
    options: [
      { name: 'Size', values: sizes },
      { name: 'Colour', values: [...seed.colours] },
    ],
    variants,
    images,
    swatches: seed.colours.map((name) => ({ name, hex: productColours[name] })),
    meta,
    seo: seoFor(seed),
    badge,
    createdAt: new Date(CATALOG_DATE - seed.daysAgo * DAY_MS + 9 * 3_600_000).toISOString(),
    salesRank: seed.rank,
  };
}

// prettier-ignore
const seeds: ProductSeed[] = [
  // ------------------------------------------------------------------ Kurti (18)
  { handle: 'kurti-ivory-chanderi-01', type: 'Kurti', price: 3495, colours: ['Ivory', 'Blush'], fabric: 'Chanderi', occasion: ['Everyday', 'Work'], sleeve: '3/4 sleeve', fit: 'Straight', neck: 'Mandarin', workType: 'Zari', daysAgo: 8, rank: 8, soldOutSizes: ['XS'], tags: ['kurti-set'] },
  { handle: 'kurti-maroon-silk-02', type: 'Kurti', price: 4295, compareAtPrice: 5495, colours: ['Maroon', 'Green'], fabric: 'Silk', occasion: ['Festive'], sleeve: '3/4 sleeve', fit: 'Anarkali', neck: 'Round', workType: 'Zari', daysAgo: 81, rank: 13, soldOutSizes: ['XXL'] },
  { handle: 'kurti-blush-cotton-03', type: 'Kurti', price: 2495, colours: ['Blush', 'Ivory', 'Green'], fabric: 'Cotton', occasion: ['Everyday'], sleeve: 'Short sleeve', fit: 'A-line', neck: 'V-neck', workType: 'Print', daysAgo: 4, rank: 18, soldOutSizes: ['S'], tags: ['co-ord'] },
  { handle: 'kurti-green-linen-04', type: 'Kurti', price: 3295, compareAtPrice: 3995, colours: ['Green', 'Ivory'], fabric: 'Linen', occasion: ['Work', 'Everyday'], sleeve: 'Full sleeve', fit: 'Straight', neck: 'Mandarin', workType: 'Plain', daysAgo: 93, rank: 21, soldOutSizes: ['XS', 'XXL'] },
  { handle: 'kurti-gold-tissue-05', type: 'Kurti', price: 5995, colours: ['Gold', 'Ivory'], fabric: 'Silk', occasion: ['Festive'], sleeve: '3/4 sleeve', fit: 'Anarkali', neck: 'Sweetheart', workType: 'Mirror work', daysAgo: 50, rank: 1, soldOutSizes: ['M'] },
  { handle: 'kurti-brown-handloom-06', type: 'Kurti', price: 2995, colours: ['Brown', 'Ivory'], fabric: 'Cotton', occasion: ['Everyday'], sleeve: '3/4 sleeve', fit: 'Relaxed', neck: 'Round', workType: 'Embroidery', daysAgo: 110, rank: 4, soldOut: true },
  { handle: 'kurti-white-cotton-07', type: 'Kurti', price: 1495, colours: ['White', 'Blue'], fabric: 'Cotton', occasion: ['Everyday', 'Work'], sleeve: 'Short sleeve', fit: 'Regular', neck: 'Round', workType: 'Print', daysAgo: 2, rank: 24, tags: ['co-ord'] },
  { handle: 'kurti-blue-linen-08', type: 'Kurti', price: 1995, compareAtPrice: 2795, colours: ['Blue', 'White'], fabric: 'Linen', occasion: ['Work'], sleeve: 'Sleeveless', fit: 'Relaxed', neck: 'V-neck', workType: 'Plain', daysAgo: 35, rank: 33, soldOutSizes: ['L'] },
  { handle: 'kurti-black-georgette-09', type: 'Kurti', price: 3995, compareAtPrice: 7995, colours: ['Black', 'Maroon'], fabric: 'Georgette', occasion: ['Festive'], sleeve: 'Full sleeve', fit: 'Anarkali', neck: 'Sweetheart', workType: 'Embroidery', daysAgo: 60, rank: 9 },
  { handle: 'kurti-ivory-cotton-set-10', type: 'Kurti', price: 4495, colours: ['Ivory', 'Gold'], fabric: 'Cotton', occasion: ['Festive', 'Everyday'], sleeve: '3/4 sleeve', fit: 'Straight', neck: 'Mandarin', workType: 'Embroidery', daysAgo: 15, rank: 11, soldOutSizes: ['XL'], tags: ['kurti-set'] },
  { handle: 'kurti-blush-chanderi-11', type: 'Kurti', price: 2795, colours: ['Blush', 'White'], fabric: 'Chanderi', occasion: ['Work'], sleeve: 'Sleeveless', fit: 'A-line', neck: 'Boat', workType: 'Zari', daysAgo: 70, rank: 41, soldOutSizes: ['XS'] },
  { handle: 'kurti-green-silk-set-12', type: 'Kurti', price: 6495, compareAtPrice: 9995, colours: ['Green', 'Gold'], fabric: 'Silk', occasion: ['Wedding', 'Festive'], sleeve: 'Full sleeve', fit: 'Anarkali', neck: 'V-neck', workType: 'Zari', daysAgo: 25, rank: 16, soldOutSizes: ['S', 'M'], tags: ['kurti-set'] },
  { handle: 'kurti-maroon-velvet-13', type: 'Kurti', price: 7495, colours: ['Maroon', 'Black'], fabric: 'Velvet', occasion: ['Wedding'], sleeve: 'Full sleeve', fit: 'Straight', neck: 'Round', workType: 'Embroidery', daysAgo: 100, rank: 38 },
  { handle: 'kurti-brown-linen-coord-14', type: 'Kurti', price: 3795, colours: ['Brown', 'Ivory'], fabric: 'Linen', occasion: ['Everyday', 'Work'], sleeve: 'Short sleeve', fit: 'Relaxed', neck: 'Mandarin', workType: 'Plain', daysAgo: 12, rank: 35, soldOutSizes: ['XXL'], tags: ['co-ord'] },
  { handle: 'kurti-blue-print-15', type: 'Kurti', price: 1795, colours: ['Blue', 'Ivory'], fabric: 'Cotton', occasion: ['Everyday'], sleeve: 'Sleeveless', fit: 'A-line', neck: 'Boat', workType: 'Print', daysAgo: 45, rank: 44 },
  { handle: 'kurti-black-organza-16', type: 'Kurti', price: 5495, compareAtPrice: 6995, colours: ['Black', 'Gold'], fabric: 'Organza', occasion: ['Festive'], sleeve: 'Short sleeve', fit: 'Regular', neck: 'Sweetheart', workType: 'Mirror work', daysAgo: 38, rank: 30, soldOutSizes: ['L', 'XL'] },
  { handle: 'kurti-white-chanderi-17', type: 'Kurti', price: 3195, colours: ['White', 'Gold'], fabric: 'Chanderi', occasion: ['Work', 'Festive'], sleeve: 'Full sleeve', fit: 'Regular', neck: 'V-neck', workType: 'Zari', daysAgo: 88, rank: 47 },
  { handle: 'kurti-gold-georgette-coord-18', type: 'Kurti', price: 4995, compareAtPrice: 8295, colours: ['Gold', 'Blush'], fabric: 'Georgette', occasion: ['Festive'], sleeve: 'Sleeveless', fit: 'Straight', neck: 'Boat', workType: 'Mirror work', daysAgo: 19, rank: 27, soldOutSizes: ['XS'], tags: ['co-ord'] },

  // ---------------------------------------------------------------- Lehenga (15)
  { handle: 'lehenga-ivory-raw-silk-01', type: 'Lehenga', price: 18995, colours: ['Ivory', 'Gold'], fabric: 'Silk', occasion: ['Wedding', 'Festive'], sleeve: 'Short sleeve', neck: 'Sweetheart', workType: 'Zari', daysAgo: 6, rank: 14, soldOutSizes: ['XXL'] },
  { handle: 'lehenga-maroon-velvet-02', type: 'Lehenga', price: 24995, colours: ['Maroon'], fabric: 'Velvet', occasion: ['Wedding'], sleeve: 'Full sleeve', neck: 'V-neck', workType: 'Embroidery', daysAgo: 55, rank: 3, soldOutSizes: ['XS'] },
  { handle: 'lehenga-blush-organza-03', type: 'Lehenga', price: 16495, compareAtPrice: 20995, colours: ['Blush', 'Ivory'], fabric: 'Organza', occasion: ['Festive', 'Wedding'], sleeve: 'Sleeveless', neck: 'Sweetheart', workType: 'Embroidery', daysAgo: 84, rank: 17, soldOutSizes: ['L'] },
  { handle: 'lehenga-green-silk-04', type: 'Lehenga', price: 14995, colours: ['Green', 'Gold'], fabric: 'Silk', occasion: ['Festive'], sleeve: 'Short sleeve', neck: 'Boat', workType: 'Zari', daysAgo: 18, rank: 10, soldOutSizes: ['S'] },
  { handle: 'lehenga-gold-tissue-05', type: 'Lehenga', price: 22495, compareAtPrice: 27995, colours: ['Gold'], fabric: 'Silk', occasion: ['Wedding'], sleeve: 'Sleeveless', neck: 'Sweetheart', workType: 'Zari', daysAgo: 115, rank: 6, soldOutSizes: ['XS', 'M'] },
  { handle: 'lehenga-blue-georgette-06', type: 'Lehenga', price: 9995, compareAtPrice: 13995, colours: ['Blue', 'Blush'], fabric: 'Georgette', occasion: ['Festive'], sleeve: '3/4 sleeve', neck: 'V-neck', workType: 'Mirror work', daysAgo: 40, rank: 29 },
  { handle: 'lehenga-black-velvet-07', type: 'Lehenga', price: 32995, colours: ['Black', 'Maroon'], fabric: 'Velvet', occasion: ['Wedding'], sleeve: 'Full sleeve', neck: 'Round', workType: 'Zari', daysAgo: 36, rank: 23, soldOutSizes: ['M'] },
  { handle: 'lehenga-white-organza-08', type: 'Lehenga', price: 12495, compareAtPrice: 24995, colours: ['White', 'Gold'], fabric: 'Organza', occasion: ['Festive'], sleeve: 'Sleeveless', neck: 'Boat', workType: 'Embroidery', daysAgo: 65, rank: 32 },
  { handle: 'lehenga-maroon-silk-bridal-09', type: 'Lehenga', price: 49995, colours: ['Maroon', 'Gold'], fabric: 'Silk', occasion: ['Wedding'], sleeve: '3/4 sleeve', neck: 'Sweetheart', workType: 'Zari', daysAgo: 9, rank: 2, soldOutSizes: ['XXL'] },
  { handle: 'lehenga-green-chanderi-10', type: 'Lehenga', price: 8995, colours: ['Green', 'Ivory'], fabric: 'Chanderi', occasion: ['Festive', 'Everyday'], sleeve: 'Short sleeve', neck: 'Round', workType: 'Print', daysAgo: 75, rank: 39 },
  { handle: 'lehenga-blush-silk-11', type: 'Lehenga', price: 27995, compareAtPrice: 34995, colours: ['Blush', 'Gold'], fabric: 'Silk', occasion: ['Wedding'], sleeve: 'Short sleeve', neck: 'V-neck', workType: 'Embroidery', daysAgo: 32, rank: 20, soldOutSizes: ['XS'] },
  { handle: 'lehenga-brown-cotton-12', type: 'Lehenga', price: 9495, colours: ['Brown', 'Gold'], fabric: 'Cotton', occasion: ['Festive'], sleeve: 'Sleeveless', neck: 'Round', workType: 'Mirror work', daysAgo: 105, rank: 46, soldOut: true },
  { handle: 'lehenga-ivory-georgette-13', type: 'Lehenga', price: 15995, compareAtPrice: 19995, colours: ['Ivory', 'Blue'], fabric: 'Georgette', occasion: ['Festive', 'Wedding'], sleeve: '3/4 sleeve', neck: 'Boat', workType: 'Mirror work', daysAgo: 14, rank: 26, soldOutSizes: ['L'] },
  { handle: 'lehenga-gold-organza-14', type: 'Lehenga', price: 19495, colours: ['Gold', 'Ivory'], fabric: 'Organza', occasion: ['Wedding'], sleeve: 'Full sleeve', neck: 'Sweetheart', workType: 'Zari', daysAgo: 98, rank: 36 },
  { handle: 'lehenga-black-georgette-15', type: 'Lehenga', price: 11995, colours: ['Black', 'White'], fabric: 'Georgette', occasion: ['Festive'], sleeve: '3/4 sleeve', neck: 'V-neck', workType: 'Embroidery', daysAgo: 48, rank: 43, soldOutSizes: ['S'] },

  // ------------------------------------------------------------------ Saree (15)
  { handle: 'saree-ivory-banarasi-01', type: 'Saree', price: 12995, colours: ['Ivory', 'Maroon'], fabric: 'Silk', occasion: ['Wedding', 'Festive'], workType: 'Zari', daysAgo: 10, rank: 5, soldOutColours: ['Maroon'] },
  { handle: 'saree-green-kanjivaram-02', type: 'Saree', price: 18995, colours: ['Green', 'Gold'], fabric: 'Silk', occasion: ['Wedding'], workType: 'Zari', daysAgo: 72, rank: 15, soldOutColours: ['Gold'] },
  { handle: 'saree-blush-organza-03', type: 'Saree', price: 6995, compareAtPrice: 8995, colours: ['Blush', 'Ivory'], fabric: 'Organza', occasion: ['Festive', 'Everyday'], workType: 'Print', daysAgo: 113, rank: 28, soldOutColours: ['Ivory'] },
  { handle: 'saree-brown-tussar-04', type: 'Saree', price: 8495, colours: ['Brown', 'Gold'], fabric: 'Silk', occasion: ['Work', 'Everyday'], workType: 'Embroidery', daysAgo: 21, rank: 25, soldOutColours: ['Brown'] },
  { handle: 'saree-maroon-georgette-05', type: 'Saree', price: 9995, compareAtPrice: 12495, colours: ['Maroon', 'Blush'], fabric: 'Georgette', occasion: ['Festive'], workType: 'Embroidery', daysAgo: 33, rank: 7, soldOutColours: ['Blush'] },
  { handle: 'saree-white-cotton-06', type: 'Saree', price: 2495, colours: ['White', 'Blue'], fabric: 'Cotton', occasion: ['Everyday', 'Work'], workType: 'Print', daysAgo: 1, rank: 12 },
  { handle: 'saree-blue-linen-07', type: 'Saree', price: 3495, compareAtPrice: 4995, colours: ['Blue', 'Ivory'], fabric: 'Linen', occasion: ['Work'], workType: 'Plain', daysAgo: 58, rank: 34 },
  { handle: 'saree-black-georgette-08', type: 'Saree', price: 7495, compareAtPrice: 14995, colours: ['Black', 'Gold'], fabric: 'Georgette', occasion: ['Festive'], workType: 'Mirror work', daysAgo: 42, rank: 19, soldOutColours: ['Gold'] },
  { handle: 'saree-gold-silk-09', type: 'Saree', price: 29995, colours: ['Gold', 'Maroon'], fabric: 'Silk', occasion: ['Wedding'], workType: 'Zari', daysAgo: 44, rank: 31 },
  { handle: 'saree-ivory-chanderi-10', type: 'Saree', price: 5495, colours: ['Ivory', 'Gold'], fabric: 'Chanderi', occasion: ['Work', 'Festive'], workType: 'Zari', daysAgo: 90, rank: 42 },
  { handle: 'saree-green-cotton-11', type: 'Saree', price: 2995, compareAtPrice: 3995, colours: ['Green', 'Brown'], fabric: 'Cotton', occasion: ['Everyday'], workType: 'Print', daysAgo: 67, rank: 40, soldOutColours: ['Brown'] },
  { handle: 'saree-maroon-velvet-12', type: 'Saree', price: 16995, colours: ['Maroon', 'Black'], fabric: 'Velvet', occasion: ['Wedding'], workType: 'Embroidery', daysAgo: 118, rank: 45 },
  { handle: 'saree-blue-organza-13', type: 'Saree', price: 8995, colours: ['Blue', 'Blush'], fabric: 'Organza', occasion: ['Festive'], workType: 'Mirror work', daysAgo: 16, rank: 22 },
  { handle: 'saree-white-linen-14', type: 'Saree', price: 4495, compareAtPrice: 5995, colours: ['White', 'Black'], fabric: 'Linen', occasion: ['Work'], workType: 'Plain', daysAgo: 80, rank: 48, soldOut: true },
  { handle: 'saree-brown-chanderi-15', type: 'Saree', price: 6495, colours: ['Brown', 'Ivory'], fabric: 'Chanderi', occasion: ['Everyday', 'Festive'], workType: 'Embroidery', daysAgo: 5, rank: 37 },
];

export type MockProduct = Product & {
  /** Position in the best-selling order (Shopify's BEST_SELLING sort key). */
  salesRank: number;
};

export const mockProducts: MockProduct[] = seeds.map(buildProduct);
