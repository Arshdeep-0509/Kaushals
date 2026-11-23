'use client';

import * as React from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { FilterGroup, FilterOption } from '@/lib/listing/filters';
import { cn } from '@/lib/utils';

/*
 * Option renderers for the filter sidebar. `selected` comes from the optimistic listing
 * state, so controls respond instantly; counts and disabled flags come from the server and
 * catch up when the new results arrive.
 */

type OptionsProps = {
  group: FilterGroup;
  selected: string[];
  onToggle: (value: string) => void;
};

/** Long groups get a search box once "+ N more" is open (Myntra pattern). */
const SEARCH_THRESHOLD = 10;

/** "(12)" for sighted users; ", 12 products" for screen readers. */
function Count({ count }: { count: number }) {
  return (
    <>
      <span aria-hidden className="text-xs text-brown-soft">
        ({count})
      </span>
      <span className="sr-only">
        , {count} {count === 1 ? 'product' : 'products'}
      </span>
    </>
  );
}

const rowClasses =
  'flex min-h-7 cursor-pointer items-center gap-2.5 py-2 text-sm has-[button:disabled]:cursor-not-allowed has-[button:disabled]:text-brown-soft';

function CheckboxRow({
  option,
  checked,
  onToggle,
  swatch,
}: {
  option: FilterOption;
  checked: boolean;
  onToggle: (value: string) => void;
  swatch?: boolean;
}) {
  return (
    <label className={rowClasses}>
      <Checkbox
        className="size-4"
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
      <Count count={option.count} />
    </label>
  );
}

/** Checkbox and swatch groups: first 6, then "+ N more" expanding inline. */
export function CheckboxOptions({ group, selected, onToggle }: OptionsProps) {
  const [expanded, setExpanded] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const listId = React.useId();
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
          />
        ))}
      </div>
      {group.moreOptions.length > 0 ? (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => {
            setExpanded((v) => !v);
            setQuery('');
          }}
          className="mt-1 inline-flex min-h-11 cursor-pointer items-center self-start text-[13px] font-medium text-sale hover:text-ink lg:min-h-8"
        >
          {expanded ? 'Show less' : `+ ${group.moreOptions.length} more`}
        </button>
      ) : null}
    </div>
  );
}

/** Size chips, 48×40. aria-pressed toggles; sizes with no results are disabled. */
export function SizeOptions({ group, selected, onToggle }: OptionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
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
              // ::after extends the 40px chip to a 44px hit area.
              "relative h-10 min-w-12 cursor-pointer border px-2.5 text-[13px] after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-['']",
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
export function DiscountOptions({ group, selected, onToggle }: OptionsProps) {
  return (
    <RadioGroup
      value={selected[0] ?? ''}
      onValueChange={onToggle}
      aria-label={group.label}
      className="gap-0"
    >
      {group.options.map((option) => (
        <label key={option.value} className={rowClasses}>
          <RadioGroupItem
            value={option.value}
            className="size-4"
            disabled={option.disabled && !selected.includes(option.value)}
          />
          <span>{option.label}</span>
          <Count count={option.count} />
        </label>
      ))}
    </RadioGroup>
  );
}
