'use client';

import * as React from 'react';

import { SizeGuideTable, UnitToggle, type SizeUnit } from '@/components/product/size-guide';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { SizeChart } from '@/lib/types';

/** One tab per product type, with the product page's table. The unit applies to them all. */
export function SizeTables({ charts }: { charts: SizeChart[] }) {
  const [unit, setUnit] = React.useState<SizeUnit>('in');
  return (
    <Tabs defaultValue={charts[0]?.productType}>
      <TabsList aria-label="Product type">
        {charts.map(({ productType }) => (
          <TabsTrigger key={productType} value={productType}>
            {productType}
          </TabsTrigger>
        ))}
      </TabsList>
      <UnitToggle unit={unit} onChange={setUnit} />
      {charts.map((chart) => (
        <TabsContent key={chart.productType} value={chart.productType}>
          <SizeGuideTable chart={chart} unit={unit} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
