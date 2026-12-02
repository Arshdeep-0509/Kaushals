'use client';

import * as React from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { formatPriceParam, type PriceRange } from '@/lib/listing/facets';
import type { FilterGroup } from '@/lib/listing/filters';
import { formatINR } from '@/lib/utils';

import {
  OptionCount,
  optionControlClasses,
  optionRowClasses,
  type FilterDensity,
} from './filter-options';

const STEP = 500;
const COMMIT_DELAY_MS = 300;

type PriceFilterProps = {
  group: FilterGroup;
  price: PriceRange | null;
  onRange: (range: PriceRange | null) => void;
  onPreset: (value: string) => void;
  density?: FilterDensity;
};

/**
 * Dual-thumb slider (commits on release, debounced 300ms) with the two values below, then
 * the preset ranges as checkboxes. A thumb at either end means "no bound" on that side.
 */
export function PriceFilter({
  group,
  price,
  onRange,
  onPreset,
  density = 'sidebar',
}: PriceFilterProps) {
  const bounds = group.range;
  const selected = price ? formatPriceParam(price) : null;

  return (
    <div className="flex flex-col">
      {bounds ? (
        // Re-key on the applied range so presets, chips and Clear all reset the thumbs.
        <PriceSlider
          key={selected ?? 'any'}
          bounds={bounds}
          price={price}
          onRange={onRange}
          density={density}
        />
      ) : null}
      <div className="mt-2 flex flex-col">
        {group.options.map((option) => {
          const checked = selected === option.value;
          return (
            <label key={option.value} className={optionRowClasses[density]}>
              <Checkbox
                className={optionControlClasses[density]}
                checked={checked}
                disabled={option.disabled && !checked}
                onCheckedChange={() => onPreset(option.value)}
              />
              <span>{option.label}</span>
              <OptionCount count={option.count} density={density} />
            </label>
          );
        })}
      </div>
    </div>
  );
}

function PriceSlider({
  bounds,
  price,
  onRange,
  density,
}: {
  bounds: { min: number; max: number };
  price: PriceRange | null;
  onRange: (range: PriceRange | null) => void;
  density: FilterDensity;
}) {
  const min = Math.floor(bounds.min / STEP) * STEP;
  const max = Math.ceil(bounds.max / STEP) * STEP;
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const [values, setValues] = React.useState<[number, number]>(() => [
    clamp(price?.min ?? min),
    clamp(price?.max ?? max),
  ]);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const commit = ([lo, hi]: number[]) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const range: PriceRange = {
        min: lo === undefined || lo <= min ? null : lo,
        max: hi === undefined || hi >= max ? null : hi,
      };
      onRange(range.min === null && range.max === null ? null : range);
    }, COMMIT_DELAY_MS);
  };

  return (
    <div className={density === 'touch' ? 'px-2 pt-3 pb-2' : 'px-2'}>
      <Slider
        min={min}
        max={max}
        step={STEP}
        minStepsBetweenThumbs={1}
        value={values}
        onValueChange={(next) => setValues([next[0] ?? min, next[1] ?? max])}
        onValueCommit={commit}
        thumbLabels={['Minimum price', 'Maximum price']}
      />
      <div className="-mx-2 mt-1 flex items-center gap-2 text-[13px] text-brown-soft">
        <output className="flex h-9 flex-1 items-center border border-line bg-white px-2.5 text-brown">
          {formatINR(values[0])}
        </output>
        <span aria-hidden>—</span>
        <output className="flex h-9 flex-1 items-center border border-line bg-white px-2.5 text-brown">
          {formatINR(values[1])}
        </output>
      </div>
    </div>
  );
}
