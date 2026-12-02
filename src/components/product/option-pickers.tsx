'use client';

import * as React from 'react';
import { Ruler } from 'lucide-react';

import type { ColourSwatch } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Arrow keys over a radio group: returns the index to move to, or null. */
function arrowStep(event: React.KeyboardEvent, index: number, count: number): number | null {
  const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
  const back = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
  if (!forward && !back) return null;
  event.preventDefault();
  return (index + (forward ? 1 : -1) + count) % count;
}

const groupLabel = 'text-xs font-medium tracking-[0.2em] uppercase';
const groupValue = 'text-sm font-normal tracking-[0.04em] normal-case';

/**
 * "COLOUR: Ivory" and 44–48px swatch radios (white ring, 4px padding, swatch with a line
 * border; selected ring 1.5px brown). Colours with nothing in stock get a diagonal line but
 * stay selectable (to see the photos). Arrow keys move the selection, like native radios.
 */
export function ColourPicker({
  swatches,
  value,
  soldOut,
  onChange,
}: {
  swatches: ColourSwatch[];
  value: string;
  /** Colours with no size in stock. */
  soldOut: Set<string>;
  onChange: (colour: string) => void;
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const labelId = React.useId();

  return (
    <div className="flex flex-col gap-2.5 md:gap-3">
      <p id={labelId} className={groupLabel}>
        Colour: <span className={groupValue}>{value}</span>
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-2 lg:gap-2.5">
        {swatches.map((swatch, index) => {
          const checked = swatch.name === value;
          const unavailable = soldOut.has(swatch.name);
          return (
            <button
              key={swatch.name}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={unavailable ? `${swatch.name}, sold out` : swatch.name}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(swatch.name)}
              onKeyDown={(event) => {
                const next = arrowStep(event, index, swatches.length);
                if (next === null) return;
                const target = swatches[next];
                if (target) onChange(target.name);
                refs.current[next]?.focus();
              }}
              className={cn(
                'relative size-12 cursor-pointer rounded-full bg-white p-1 md:size-[46px] lg:size-11',
                'transition-[border-color] duration-(--duration-fast) ease-luxe',
                checked ? 'border-[1.5px] border-brown' : 'border border-line hover:border-brown',
              )}
            >
              <span
                aria-hidden
                className="block size-full rounded-full border border-line"
                style={{ backgroundColor: swatch.hex }}
              />
              {unavailable ? (
                <span
                  aria-hidden
                  className="absolute inset-1 overflow-hidden rounded-full before:absolute before:top-1/2 before:left-1/2 before:h-px before:w-[140%] before:-translate-x-1/2 before:-rotate-45 before:bg-brown/70"
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export type SizeOption = { size: string; available: boolean; quantity: number };

/**
 * Size radios. Header: "SELECT SIZE" (mobile) / "SIZE: M" (md+), and the Size guide button.
 * Chips: mobile 6-column grid (48px), tablet 3 columns, desktop wrapping 56x48. Sold-out
 * sizes are struck through (#A8927A) but stay focusable: choosing one opens Notify me
 * instead of selecting it (`pending` marks it with the selected ring).
 */
export const SizePicker = React.forwardRef<
  HTMLDivElement,
  {
    options: SizeOption[];
    value: string | null;
    /** Sold-out size whose Notify me form is open. */
    pending: string | null;
    error: string | null;
    shake: boolean;
    onAnimationEnd: () => void;
    onSelect: (size: string) => void;
    onSoldOut: (size: string) => void;
    onSizeGuide: () => void;
    lowStock: string | null;
  }
>(function SizePicker(
  {
    options,
    value,
    pending,
    error,
    shake,
    onAnimationEnd,
    onSelect,
    onSoldOut,
    onSizeGuide,
    lowStock,
  },
  ref,
) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const labelId = React.useId();
  const errorId = React.useId();
  // One tab stop: the selected size, else the first chip.
  const focusIndex = Math.max(
    0,
    options.findIndex((o) => o.size === (value ?? pending)),
  );

  const choose = (option: SizeOption) =>
    option.available ? onSelect(option.size) : onSoldOut(option.size);

  return (
    <div
      ref={ref}
      onAnimationEnd={onAnimationEnd}
      className={cn(
        'flex scroll-mt-28 flex-col gap-2.5 md:gap-3',
        shake && 'motion-safe:animate-shake',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p id={labelId} className={groupLabel}>
          <span className="md:hidden">Select size</span>
          <span className="hidden md:inline">
            Size{value ? ': ' : ''}
            {value ? <span className={groupValue}>{value}</span> : null}
          </span>
        </p>
        <button
          type="button"
          onClick={onSizeGuide}
          aria-haspopup="dialog"
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-[13px] font-medium text-sale md:font-normal md:text-brown md:underline md:decoration-gold md:underline-offset-4"
        >
          <Ruler className="size-4" strokeWidth={1.4} aria-hidden />
          Size guide
        </button>
      </div>

      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        className="grid grid-cols-6 gap-1.5 md:grid-cols-3 md:gap-2 lg:flex lg:flex-wrap"
      >
        {options.map((option, index) => {
          const checked = option.size === value;
          const marked = checked || option.size === pending;
          return (
            <button
              key={option.size}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={option.available ? option.size : `${option.size}, sold out`}
              tabIndex={index === focusIndex ? 0 : -1}
              onClick={() => choose(option)}
              onKeyDown={(event) => {
                const next = arrowStep(event, index, options.length);
                if (next === null) return;
                const target = options[next];
                // Arrows select available sizes; a sold-out size waits for Enter / Space.
                if (target?.available) onSelect(target.size);
                refs.current[next]?.focus();
              }}
              className={cn(
                'h-12 cursor-pointer px-3 text-sm transition-colors duration-(--duration-fast) ease-luxe lg:min-w-14',
                option.size.length > 3 && 'col-span-2 md:col-span-1',
                checked
                  ? 'border border-brown bg-brown text-ivory'
                  : marked
                    ? 'border-[1.5px] border-brown bg-white'
                    : 'border border-line bg-white hover:border-brown',
                !option.available && 'text-sold-out line-through',
              )}
            >
              {option.size}
            </button>
          );
        })}
      </div>

      <p id={errorId} aria-live="polite" className="text-[13px] text-sale empty:hidden">
        {error ?? ''}
      </p>
      {lowStock ? <p className="text-[13px] text-sale">{lowStock}</p> : null}
    </div>
  );
});
