'use client';

import * as React from 'react';

import { Switch } from '@/components/ui/switch';
import type { FilterGroup } from '@/lib/listing/filters';
import { selectedValues, type ListingState, type PriceRange } from '@/lib/listing/state';
import { cn } from '@/lib/utils';

import {
  CheckboxOptions,
  DiscountOptions,
  SizeOptions,
  type FilterDensity,
} from './filter-options';
import { PriceFilter } from './price-filter';

export type FilterActions = {
  toggle: (group: FilterGroup['id'], value: string) => void;
  setRange: (range: PriceRange | null) => void;
};

type FilterGroupViewProps = {
  group: FilterGroup;
  /** The state the controls show: URL state (sidebar) or staged state (drawer, sheet). */
  state: ListingState;
  actions: FilterActions;
  density: FilterDensity;
};

/**
 * The body of one filter group, by type. Shared by the desktop sidebar (instant) and the
 * tablet drawer / mobile sheet (staged until Apply): only `state` and `actions` differ.
 */
export function FilterGroupView({ group, state, actions, density }: FilterGroupViewProps) {
  const selected = selectedValues(state, group.id);
  const toggle = (value: string) => actions.toggle(group.id, value);

  switch (group.type) {
    case 'size':
      return <SizeOptions group={group} selected={selected} onToggle={toggle} density={density} />;
    case 'radio':
      return (
        <DiscountOptions group={group} selected={selected} onToggle={toggle} density={density} />
      );
    case 'range':
      return (
        <PriceFilter
          group={group}
          price={state.price}
          onRange={actions.setRange}
          onPreset={toggle}
          density={density}
        />
      );
    case 'toggle':
      return <AvailabilitySwitch group={group} state={state} actions={actions} density={density} />;
    default:
      return (
        <CheckboxOptions group={group} selected={selected} onToggle={toggle} density={density} />
      );
  }
}

/** "In stock only" with a switch on the right. */
export function AvailabilitySwitch({
  group,
  state,
  actions,
  density,
  labelClassName,
}: FilterGroupViewProps & { labelClassName?: string }) {
  const id = React.useId();
  const option = group.options[0];
  if (!option) return null;

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3',
        density === 'touch' && 'min-h-12 md:min-h-11',
      )}
    >
      <label
        htmlFor={id}
        className={cn('cursor-pointer', labelClassName ?? 'text-sm md:text-[15px]')}
      >
        {option.label}
      </label>
      <Switch
        id={id}
        checked={state.inStock}
        disabled={option.disabled && !state.inStock}
        onCheckedChange={() => actions.toggle(group.id, option.value)}
      />
    </div>
  );
}
