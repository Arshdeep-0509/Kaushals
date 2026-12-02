import type { ProductType, SizeChart } from '@/lib/types';

/*
 * Body measurements per product type, in inches (the UI converts to cm). Placeholder values
 * in realistic ranges. Shopify: a `size_chart` metaobject per category.
 */

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

/** Evenly spaced measurements: start, step per size. */
const series = (start: number, step: number) => SIZES.map((_, i) => start + i * step);

function chart(
  productType: ProductType,
  columns: SizeChart['columns'],
  values: (number | string)[][],
): SizeChart {
  return {
    productType,
    columns,
    rows: SIZES.map((size, i) => ({ size, values: values.map((column) => column[i] ?? '') })),
  };
}

export const mockSizeCharts: Record<ProductType, SizeChart> = {
  Kurti: chart(
    'Kurti',
    [
      { key: 'bust', label: 'Bust' },
      { key: 'waist', label: 'Waist' },
      { key: 'hip', label: 'Hip' },
      { key: 'length', label: 'Length' },
    ],
    [series(32, 2), series(26, 2), series(35, 2), series(44, 0.5)],
  ),
  Lehenga: chart(
    'Lehenga',
    [
      { key: 'bust', label: 'Bust' },
      { key: 'waist', label: 'Waist' },
      { key: 'hip', label: 'Hip' },
      { key: 'skirt', label: 'Skirt length' },
    ],
    [series(32, 2), series(26, 2), series(35, 2), series(40, 0.5)],
  ),
  Saree: chart(
    'Saree',
    [
      { key: 'blouseBust', label: 'Blouse bust' },
      { key: 'sareeLength', label: 'Saree length' },
      { key: 'blousePiece', label: 'Blouse piece' },
    ],
    [series(32, 2), SIZES.map(() => '5.5 m'), SIZES.map(() => '0.8 m')],
  ),
};
