import { productColours } from '@/lib/design-tokens';
import type { ProductType } from '@/lib/types';
import { formatINR } from '@/lib/utils';

/*
 * The listing vocabulary: every filter group, its URL param and the values it accepts.
 * Client-safe (no zod, no data layer) so filter UI, chips and URL helpers share it.
 * URL values are slugs of the labels: "3/4 sleeve" -> "3-4-sleeve", "Free size" -> "free-size".
 */

export type FilterType = 'checkbox' | 'swatch' | 'size' | 'radio' | 'range' | 'toggle';

/** Groups that hold a list of values (checkbox, swatch, size). */
export const MULTI_FACET_IDS = [
  'category',
  'colour',
  'size',
  'fabric',
  'occasion',
  'sleeve',
  'fit',
  'neck',
  'workType',
  'sareeLength',
  'blouse',
] as const;

export type MultiFacetId = (typeof MULTI_FACET_IDS)[number];
export type FilterGroupId = MultiFacetId | 'price' | 'discount' | 'availability';

export type FacetValue = { value: string; label: string; hex?: string };

export type FacetDefinition = {
  id: FilterGroupId;
  label: string;
  type: FilterType;
  /** Query-string key. */
  param: string;
  /** Product types the group applies to; omitted = all. */
  appliesTo?: ProductType[];
  /** Known values in display order. Unknown URL values are ignored. */
  values: FacetValue[];
};

export function slugify(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const fromLabels = (labels: readonly string[]): FacetValue[] =>
  labels.map((label) => ({ value: slugify(label), label }));

export const PRODUCT_TYPES: ProductType[] = ['Kurti', 'Lehenga', 'Saree'];

export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free size'] as const;
export const FABRICS = [
  'Cotton',
  'Linen',
  'Silk',
  'Chanderi',
  'Georgette',
  'Organza',
  'Velvet',
] as const;
export const OCCASIONS = ['Everyday', 'Festive', 'Wedding', 'Work'] as const;
export const SLEEVES = ['Sleeveless', 'Short sleeve', '3/4 sleeve', 'Full sleeve'] as const;
export const FITS = ['Regular', 'Relaxed', 'Straight', 'A-line', 'Anarkali'] as const;
export const NECKS = ['Round', 'V-neck', 'Mandarin', 'Boat', 'Sweetheart'] as const;
export const WORK_TYPES = ['Embroidery', 'Zari', 'Print', 'Mirror work', 'Plain'] as const;
export const SAREE_LENGTHS = ['5.5 m', '6.3 m'] as const;
export const BLOUSE_OPTIONS = ['With blouse', 'Without blouse'] as const;

export type Fabric = (typeof FABRICS)[number];
export type Occasion = (typeof OCCASIONS)[number];
export type Sleeve = (typeof SLEEVES)[number];
export type Fit = (typeof FITS)[number];
export type Neck = (typeof NECKS)[number];
export type WorkType = (typeof WORK_TYPES)[number];
export type SareeLength = (typeof SAREE_LENGTHS)[number];

export type PriceRange = {
  /** Inclusive lower bound in rupees; null = no lower bound. */
  min: number | null;
  /** Inclusive upper bound in rupees; null = no upper bound. */
  max: number | null;
};

/** "2000-4000", "-2000" (under), "15000-" (above). */
export function formatPriceParam(range: PriceRange): string {
  return `${range.min ?? ''}-${range.max ?? ''}`;
}

/** Inverse of formatPriceParam. Null for anything malformed, empty or reversed. */
export function parsePriceParam(raw: string): PriceRange | null {
  const match = /^(\d{1,7})?-(\d{1,7})?$/.exec(raw.trim());
  if (!match) return null;
  const min = match[1] !== undefined ? Number(match[1]) : null;
  const max = match[2] !== undefined ? Number(match[2]) : null;
  if (min === null && max === null) return null;
  if (min !== null && max !== null && min > max) return null;
  return { min: min === 0 ? null : min, max };
}

export function priceLabel(range: PriceRange): string {
  if (range.min === null && range.max !== null) return `Under ${formatINR(range.max)}`;
  if (range.max === null && range.min !== null) return `Above ${formatINR(range.min)}`;
  return `${formatINR(range.min ?? 0)} – ${formatINR(range.max ?? 0)}`;
}

export const PRICE_PRESETS: PriceRange[] = [
  { min: null, max: 2000 },
  { min: 2000, max: 4000 },
  { min: 4000, max: 8000 },
  { min: 8000, max: 15000 },
  { min: 15000, max: null },
];

export const DISCOUNT_STEPS = [10, 20, 30, 40, 50] as const;
export type DiscountStep = (typeof DISCOUNT_STEPS)[number];

export const discountLabel = (step: number) => `${step}% and above`;

export const IN_STOCK_LABEL = 'In stock only';

/** Every group in display order (Myntra's order). */
export const FACETS: FacetDefinition[] = [
  {
    id: 'category',
    label: 'Category',
    type: 'checkbox',
    param: 'category',
    values: fromLabels(PRODUCT_TYPES),
  },
  {
    id: 'price',
    label: 'Price',
    type: 'range',
    param: 'price',
    values: PRICE_PRESETS.map((range) => ({
      value: formatPriceParam(range),
      label: priceLabel(range),
    })),
  },
  {
    id: 'colour',
    label: 'Colour',
    type: 'swatch',
    param: 'colour',
    values: Object.entries(productColours).map(([label, hex]) => ({
      value: slugify(label),
      label,
      hex,
    })),
  },
  {
    id: 'size',
    label: 'Size',
    type: 'size',
    param: 'size',
    appliesTo: ['Kurti', 'Lehenga'],
    values: fromLabels(SIZES),
  },
  {
    id: 'discount',
    label: 'Discount',
    type: 'radio',
    param: 'discount',
    values: DISCOUNT_STEPS.map((step) => ({ value: String(step), label: discountLabel(step) })),
  },
  { id: 'fabric', label: 'Fabric', type: 'checkbox', param: 'fabric', values: fromLabels(FABRICS) },
  {
    id: 'occasion',
    label: 'Occasion',
    type: 'checkbox',
    param: 'occasion',
    values: fromLabels(OCCASIONS),
  },
  {
    id: 'sleeve',
    label: 'Sleeve',
    type: 'checkbox',
    param: 'sleeve',
    appliesTo: ['Kurti', 'Lehenga'],
    values: fromLabels(SLEEVES),
  },
  {
    id: 'fit',
    label: 'Fit',
    type: 'checkbox',
    param: 'fit',
    appliesTo: ['Kurti'],
    values: fromLabels(FITS),
  },
  {
    id: 'neck',
    label: 'Neck',
    type: 'checkbox',
    param: 'neck',
    appliesTo: ['Kurti', 'Lehenga'],
    values: fromLabels(NECKS),
  },
  {
    id: 'workType',
    label: 'Work type',
    type: 'checkbox',
    param: 'work',
    values: fromLabels(WORK_TYPES),
  },
  {
    id: 'sareeLength',
    label: 'Saree length',
    type: 'checkbox',
    param: 'length',
    appliesTo: ['Saree'],
    values: fromLabels(SAREE_LENGTHS),
  },
  {
    id: 'blouse',
    label: 'Blouse included',
    type: 'checkbox',
    param: 'blouse',
    appliesTo: ['Saree'],
    values: fromLabels(BLOUSE_OPTIONS),
  },
  {
    id: 'availability',
    label: 'Availability',
    type: 'toggle',
    param: 'instock',
    values: [{ value: '1', label: IN_STOCK_LABEL }],
  },
];

export const FACET_BY_ID = Object.fromEntries(FACETS.map((f) => [f.id, f])) as Record<
  FilterGroupId,
  FacetDefinition
>;

export function isMultiFacet(id: FilterGroupId): id is MultiFacetId {
  return (MULTI_FACET_IDS as readonly string[]).includes(id);
}

/** Label for a URL value, falling back to the raw value. */
export function facetValueLabel(id: FilterGroupId, value: string): string {
  if (id === 'price') {
    const range = parsePriceParam(value);
    return range ? priceLabel(range) : value;
  }
  return FACET_BY_ID[id].values.find((v) => v.value === value)?.label ?? value;
}
