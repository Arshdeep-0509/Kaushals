'use client';

import * as React from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { FilterGroup, FilterOption } from '@/lib/listing/filters';
import { cn } from '@/lib/utils';

/*
 * Option renderers shared by the desktop sidebar, the tablet drawer and the mobile sheet.
 * `selected` comes from the caller's state (optimistic URL state in the sidebar, staged
 * state in sheets), so controls respond instantly; counts and disabled flags come from the
 * server and catch up when the new results (or the staged count) arrive.
 */

/**
 * sidebar: desktop column (compact rows, "+ N more").
 * touch: tablet drawer and mobile sheet (44–48px rows, count on the right, every option).
 */
export type FilterDensity = 'sidebar' | 'touch';

type OptionsProps = {
  group: FilterGroup;
  selected: string[];
  onToggle: (value: string) => void;
  density?: FilterDensity;
};

/** Long groups get a search box once "+ N more" is open (Myntra pattern). */
const SEARCH_THRESHOLD = 10;

const rowBase =
  'flex cursor-pointer items-center has-[button:disabled]:cursor-not-allowed has-[button:disabled]:text-brown-soft';

export const optionRowClasses: Record<FilterDensity, string> = {
  sidebar: cn(rowBase, 'min-h-7 gap-2.5 py-2 text-sm'),
  touch: cn(
    rowBase,
    'min-h-12 gap-3 border-b border-sand py-2 text-sm last:border-b-0 md:min-h-11 md:border-b-0 md:text-[15px]',
  ),
};

export const optionControlClasses: Record<FilterDensity, string> = {
  sidebar: 'size-4',
  touch: 'size-[18px]',
};

/** "(12)" for sighted users; ", 12 products" for screen readers. */
export function OptionCount({ count, density }: { count: number; density: FilterDensity }) {
  return (
    <>
      <span
        aria-hidden
        className={cn('text-xs text-brown-soft', density === 'touch' && 'ml-auto pl-2')}
      >
        ({count})
      </span>
      <span className="sr-only">
        , {count} {count === 1 ? 'product' : 'products'}
      </span>
    </>
  );
}

function CheckboxRow({
  option,
  checked,
  onToggle,
  swatch,
  density,
}: {
  option: FilterOption;
  checked: boolean;
  onToggle: (value: string) => void;
  swatch?: boolean;
  density: FilterDensity;
}) {
  return (
    <label className={optionRowClasses[density]}>
      <Checkbox
        className={optionControlClasses[density]}
        checked={checked}
        disabled={option.disabled && !checked}
        onCheckedChange={() => onToggle(option.value)}
      />
      {swatch && option.hex ? (
        <span
          aria-hidden
          className="size-3.5 shrink-0 rounded-full border border-line"
          style={{ backgroundColor: option.hex }}
        />
      ) : null}
      <span>{option.label}</span>
      <OptionCount count={option.count} density={density} />
    </label>
  );
}

/**
 * Checkbox and swatch groups. Sidebar: first 6, then "+ N more" expanding inline.
 * Touch: every option (the sheet scrolls), with the search box for long groups.
 */
export function CheckboxOptions({ group, selected, onToggle, density = 'sidebar' }: OptionsProps) {
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const listId = React.useId();
  const expanded = moreOpen || density === 'touch';
  const swatch = group.type === 'swatch';
  const total = group.options.length + group.moreOptions.length;
  const extra = expanded ? group.moreOptions : [];
  const needle = query.trim().toLowerCase();
  const visible = [...group.options, ...extra].filter(
    (o) => !needle || o.label.toLowerCase().includes(needle),
  );

  return (
    <div className="flex flex-col">
      {expanded && total > SEARCH_THRESHOLD ? (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${group.label.toLowerCase()}`}
          aria-label={`Search ${group.label.toLowerCase()}`}
          aria-controls={listId}
          className="mb-2 h-11 w-full border border-line bg-white px-3 text-base placeholder:text-brown-soft lg:h-9 lg:text-[13px]"
        />
      ) : null}
      <div id={listId} className="flex flex-col">
        {visible.map((option) => (
          <CheckboxRow
            key={option.value}
            option={option}
            checked={selected.includes(option.value)}
            onToggle={onToggle}
            swatch={swatch}
            density={density}
          />
        ))}
      </div>
      {group.moreOptions.length > 0 && density === 'sidebar' ? (
        <button
          type="button"
          aria-expanded={moreOpen}
          aria-controls={listId}
          onClick={() => {
            setMoreOpen((v) => !v);
            setQuery('');
          }}
          className="mt-1 inline-flex min-h-11 cursor-pointer items-center self-start text-[13px] font-medium text-sale hover:text-ink lg:min-h-8"
        >
          {moreOpen ? 'Show less' : `+ ${group.moreOptions.length} more`}
        </button>
      ) : null}
    </div>
  );
}

/**
 * Size chips: 48×40 in the sidebar, a 4-per-row grid of 44px chips in sheets (wrapping
 * chips on tablet). aria-pressed toggles; sizes with no results are disabled.
 */
export function SizeOptions({ group, selected, onToggle, density = 'sidebar' }: OptionsProps) {
  const touch = density === 'touch';
  return (
    <div
      className={
        touch ? 'grid grid-cols-4 gap-2 py-2 md:flex md:flex-wrap' : 'flex flex-wrap gap-2'
      }
    >
      {[...group.options, ...group.moreOptions].map((option) => {
        const pressed = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={pressed}
            disabled={option.disabled && !pressed}
            onClick={() => onToggle(option.value)}
            className={cn(
              'relative min-w-12 cursor-pointer border px-2.5 text-[13px]',
              // Sidebar: ::after extends the 40px chip to a 44px hit area.
              touch
                ? 'h-11'
                : "h-10 after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-['']",
              'transition-colors duration-(--duration-fast) ease-luxe',
              pressed
                ? 'border-brown bg-brown text-ivory'
                : 'border-line bg-white text-brown hover:border-brown',
              'disabled:cursor-not-allowed disabled:opacity-40',
            )}
          >
            {option.label}
            <span className="sr-only">
              , {option.count} {option.count === 1 ? 'product' : 'products'}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** "10% and above" … as a radio group. Clear it from the chip or "Clear all". */
export function DiscountOptions({ group, selected, onToggle, density = 'sidebar' }: OptionsProps) {
  return (
    <RadioGroup
      value={selected[0] ?? ''}
      onValueChange={onToggle}
      aria-label={group.label}
      className="gap-0"
    >
      {group.options.map((option) => (
        <label key={option.value} className={optionRowClasses[density]}>
          <RadioGroupItem
            value={option.value}
            className={optionControlClasses[density]}
            disabled={option.disabled && !selected.includes(option.value)}
          />
          <span>{option.label}</span>
          <OptionCount count={option.count} density={density} />
        </label>
      ))}
    </RadioGroup>
  );
}
