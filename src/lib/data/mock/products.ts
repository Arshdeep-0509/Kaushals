import { productColours, type ProductColour } from '@/lib/design-tokens';
import type { Image, Product, ProductBadge, ProductMeta, ProductType, Variant } from '@/lib/types';

/*
 * 16 mock products (6 Kurti, 5 Lehenga, 5 Saree) in the exact shape the Shopify mapper
 * will produce. Titles are placeholders; handles are realistic. Every image is a labelled
 * placeholder (url: null). Array order = "featured" order; `addedOn` drives "newest".
 */

const APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const SAREE_SIZES = ['Free size'];

type ProductSeed = {
  handle: string;
  type: ProductType;
  price: number;
  compareAtPrice?: number;
  colours: ProductColour[];
  /** Sizes sold out in every colour. */
  soldOutSizes?: string[];
  /** Specific size/colour pairs sold out. */
  soldOutVariants?: { size: string; colour: ProductColour }[];
  /** Whole product sold out. */
  soldOut?: boolean;
  tags: string[];
  meta: ProductMeta;
  /** ISO date the product was added; sorts "newest". */
  addedOn: string;
};

function placeholderImage(view: string): Image {
  return {
    url: null,
    alt: `[Product name] — ${view.toLowerCase()} view`,
    width: 1200,
    height: 1600,
    label: `${view} · 3:4`,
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

function buildProduct(seed: ProductSeed, index: number): Product & { addedOn: string } {
  const sizes = seed.type === 'Saree' ? SAREE_SIZES : APPAREL_SIZES;
  const number = String(index + 1).padStart(2, '0');

  const variants: Variant[] = seed.colours.flatMap((colour) =>
    sizes.map((size, sizeIndex) => {
      const soldOut =
        seed.soldOut ||
        seed.soldOutSizes?.includes(size) ||
        seed.soldOutVariants?.some((v) => v.size === size && v.colour === colour) ||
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
      } satisfies Variant;
    }),
  );

  const available = variants.some((v) => v.available);
  const badge: ProductBadge | undefined = !available
    ? 'Sold out'
    : seed.compareAtPrice
      ? 'Sale'
      : seed.tags.includes('new')
        ? 'New'
        : undefined;

  return {
    id: `gid://shopify/Product/mock-${seed.handle}`,
    handle: seed.handle,
    title: '[Product name]',
    descriptionHtml:
      '<p>[Product description — two or three sentences on the fabric, the handwork and how to wear it.]</p>',
    vendor: "Kaushal's",
    productType: seed.type,
    tags: seed.tags,
    options: [
      { name: 'Size', values: sizes },
      { name: 'Colour', values: [...seed.colours] },
    ],
    variants,
    images: ['Front', 'Back', 'Detail', 'Styled'].map(placeholderImage),
    swatches: seed.colours.map((name) => ({ name, hex: productColours[name] })),
    meta: seed.meta,
    seo: {
      title: `[Product name] · ${seed.type}`,
      description: `[SEO description for this ${seed.type.toLowerCase()}]`,
    },
    badge,
    addedOn: seed.addedOn,
  };
}

const kurtiMeta = (meta: ProductMeta): ProductMeta => ({
  fit: 'Straight',
  sleeve: 'Three-quarter',
  care: 'Dry clean only',
  ...meta,
});

const lehengaMeta = (meta: ProductMeta): ProductMeta => ({
  setContents: 'Lehenga, blouse, dupatta',
  blouseIncluded: 'Yes (unstitched)',
  care: 'Dry clean only',
  ...meta,
});

const sareeMeta = (meta: ProductMeta): ProductMeta => ({
  sareeLength: '5.5 m + 0.8 m blouse piece',
  blouseIncluded: 'Yes (unstitched)',
  care: 'Dry clean only',
  ...meta,
});

const seeds: ProductSeed[] = [
  // ------------------------------------------------------------------ Kurti
  {
    handle: 'kurti-ivory-chanderi-01',
    type: 'Kurti',
    price: 3495,
    colours: ['Ivory', 'Blush'],
    soldOutSizes: ['XS'],
    tags: ['new', 'bestseller', 'occasion:everyday', 'occasion:work'],
    meta: kurtiMeta({
      fabric: 'Chanderi silk',
      collar: 'Mandarin',
      neckType: 'Mandarin collar',
      workType: 'Zari embroidery',
      pattern: 'Solid',
      occasion: 'Everyday, Work',
    }),
    addedOn: '2026-11-10',
  },
  {
    handle: 'kurti-maroon-silk-02',
    type: 'Kurti',
    price: 4295,
    compareAtPrice: 5495,
    colours: ['Maroon', 'Green'],
    soldOutSizes: ['XXL'],
    tags: ['occasion:festive'],
    meta: kurtiMeta({
      fabric: 'Art silk',
      neckType: 'Round neck',
      workType: 'Gota patti',
      pattern: 'Woven butti',
      occasion: 'Festive',
      discountBand: '20–30%',
    }),
    addedOn: '2026-09-02',
  },
  {
    handle: 'kurti-blush-cotton-03',
    type: 'Kurti',
    price: 2495,
    colours: ['Blush', 'Ivory', 'Green'],
    soldOutSizes: ['S'],
    tags: ['new', 'occasion:everyday'],
    meta: kurtiMeta({
      fabric: 'Cotton mul',
      fit: 'A-line',
      neckType: 'V-neck',
      workType: 'Block print',
      pattern: 'Floral',
      occasion: 'Everyday',
      care: 'Gentle hand wash',
    }),
    addedOn: '2026-11-14',
  },
  {
    handle: 'kurti-green-linen-04',
    type: 'Kurti',
    price: 3295,
    compareAtPrice: 3995,
    colours: ['Green', 'Ivory'],
    soldOutSizes: ['XS', 'XXL'],
    tags: ['occasion:work', 'occasion:everyday'],
    meta: kurtiMeta({
      fabric: 'Linen blend',
      collar: 'Band',
      neckType: 'Band collar',
      sleeve: 'Full',
      pattern: 'Solid',
      occasion: 'Work',
      discountBand: '10–20%',
      care: 'Machine wash cold',
    }),
    addedOn: '2026-08-21',
  },
  {
    handle: 'kurti-gold-tissue-05',
    type: 'Kurti',
    price: 5995,
    colours: ['Gold', 'Ivory'],
    soldOutSizes: ['M'],
    tags: ['bestseller', 'occasion:festive'],
    meta: kurtiMeta({
      fabric: 'Tissue silk',
      fit: 'Anarkali',
      neckType: 'Sweetheart',
      workType: 'Mirror and zari',
      pattern: 'Solid',
      occasion: 'Festive',
    }),
    addedOn: '2026-10-03',
  },
  {
    handle: 'kurti-brown-handloom-06',
    type: 'Kurti',
    price: 2995,
    colours: ['Brown', 'Ivory'],
    soldOut: true,
    tags: ['bestseller', 'occasion:everyday'],
    meta: kurtiMeta({
      fabric: 'Handloom cotton',
      neckType: 'Round neck',
      workType: 'Kantha stitch',
      pattern: 'Stripes',
      occasion: 'Everyday',
      care: 'Gentle hand wash',
    }),
    addedOn: '2026-07-15',
  },

  // ---------------------------------------------------------------- Lehenga
  {
    handle: 'lehenga-ivory-raw-silk-01',
    type: 'Lehenga',
    price: 18995,
    colours: ['Ivory', 'Gold'],
    soldOutSizes: ['XXL'],
    tags: ['new', 'occasion:wedding', 'occasion:festive'],
    meta: lehengaMeta({
      fabric: 'Raw silk',
      workType: 'Gota and zari',
      neckType: 'Sweetheart',
      pattern: 'Solid',
      occasion: 'Wedding, Festive',
    }),
    addedOn: '2026-11-12',
  },
  {
    handle: 'lehenga-maroon-velvet-02',
    type: 'Lehenga',
    price: 24995,
    colours: ['Maroon'],
    soldOutSizes: ['XS'],
    tags: ['bestseller', 'occasion:wedding'],
    meta: lehengaMeta({
      fabric: 'Velvet',
      workType: 'Zardozi',
      neckType: 'V-neck',
      pattern: 'All-over embroidery',
      occasion: 'Wedding',
    }),
    addedOn: '2026-09-28',
  },
  {
    handle: 'lehenga-blush-organza-03',
    type: 'Lehenga',
    price: 16495,
    compareAtPrice: 20995,
    colours: ['Blush', 'Ivory'],
    soldOutSizes: ['L'],
    tags: ['occasion:festive', 'occasion:wedding'],
    meta: lehengaMeta({
      fabric: 'Organza',
      workType: 'Sequin and thread',
      neckType: 'Square neck',
      pattern: 'Floral',
      occasion: 'Festive',
      discountBand: '20–30%',
    }),
    addedOn: '2026-08-30',
  },
  {
    handle: 'lehenga-green-silk-04',
    type: 'Lehenga',
    price: 14995,
    colours: ['Green', 'Gold'],
    soldOutSizes: ['S'],
    tags: ['new', 'occasion:festive'],
    meta: lehengaMeta({
      fabric: 'Banarasi silk',
      workType: 'Woven zari',
      neckType: 'Boat neck',
      pattern: 'Brocade',
      occasion: 'Festive',
    }),
    addedOn: '2026-11-05',
  },
  {
    handle: 'lehenga-gold-tissue-05',
    type: 'Lehenga',
    price: 22495,
    compareAtPrice: 27995,
    colours: ['Gold'],
    soldOutSizes: ['XS', 'M'],
    tags: ['bestseller', 'occasion:wedding'],
    meta: lehengaMeta({
      fabric: 'Tissue',
      workType: 'Mukaish',
      neckType: 'Sweetheart',
      pattern: 'Solid',
      occasion: 'Wedding',
      discountBand: '10–20%',
    }),
    addedOn: '2026-06-18',
  },

  // ------------------------------------------------------------------ Saree
  {
    handle: 'saree-ivory-banarasi-01',
    type: 'Saree',
    price: 12995,
    colours: ['Ivory', 'Maroon'],
    soldOutVariants: [{ size: 'Free size', colour: 'Maroon' }],
    tags: ['new', 'bestseller', 'occasion:wedding', 'occasion:festive'],
    meta: sareeMeta({
      fabric: 'Banarasi silk',
      workType: 'Woven zari',
      pattern: 'Brocade border',
      occasion: 'Wedding, Festive',
    }),
    addedOn: '2026-11-08',
  },
  {
    handle: 'saree-green-kanjivaram-02',
    type: 'Saree',
    price: 18995,
    colours: ['Green', 'Gold'],
    soldOutVariants: [{ size: 'Free size', colour: 'Gold' }],
    tags: ['occasion:wedding'],
    meta: sareeMeta({
      fabric: 'Kanjivaram silk',
      workType: 'Temple border',
      pattern: 'Checks',
      occasion: 'Wedding',
    }),
    addedOn: '2026-09-12',
  },
  {
    handle: 'saree-blush-organza-03',
    type: 'Saree',
    price: 6995,
    compareAtPrice: 8995,
    colours: ['Blush', 'Ivory'],
    soldOutVariants: [{ size: 'Free size', colour: 'Ivory' }],
    tags: ['occasion:festive', 'occasion:everyday'],
    meta: sareeMeta({
      fabric: 'Organza',
      workType: 'Hand-painted',
      pattern: 'Floral',
      occasion: 'Festive',
      discountBand: '20–30%',
    }),
    addedOn: '2026-07-30',
  },
  {
    handle: 'saree-brown-tussar-04',
    type: 'Saree',
    price: 8495,
    colours: ['Brown', 'Gold'],
    soldOutVariants: [{ size: 'Free size', colour: 'Brown' }],
    tags: ['new', 'occasion:work', 'occasion:everyday'],
    meta: sareeMeta({
      fabric: 'Tussar silk',
      workType: 'Kantha',
      pattern: 'Stripes',
      occasion: 'Work',
    }),
    addedOn: '2026-11-01',
  },
  {
    handle: 'saree-maroon-georgette-05',
    type: 'Saree',
    price: 9995,
    compareAtPrice: 12495,
    colours: ['Maroon', 'Blush'],
    soldOutVariants: [{ size: 'Free size', colour: 'Blush' }],
    tags: ['bestseller', 'occasion:festive'],
    meta: sareeMeta({
      fabric: 'Georgette',
      workType: 'Sequin',
      pattern: 'Solid with border',
      occasion: 'Festive',
      discountBand: '20–30%',
    }),
    addedOn: '2026-10-20',
  },
];

export type MockProduct = Product & { addedOn: string };

export const mockProducts: MockProduct[] = seeds.map(buildProduct);
