'use client';

import * as React from 'react';
import { ChevronDown, X } from 'lucide-react';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-media-query';
import type { CartLine } from '@/lib/cart/types';
import { cn } from '@/lib/utils';

/** Size buttons of the line's colour; sold-out sizes are struck through and disabled. */
function SizeOptions({
  line,
  onSelect,
}: {
  line: CartLine;
  onSelect: (variantId: string) => void;
}) {
  return (
    <div role="group" aria-label="Sizes" className="grid grid-cols-4 gap-2 md:grid-cols-3">
      {line.merchandise.sizeOptions.map((option) => {
        const current = option.variantId === line.merchandise.variantId;
        return (
          <button
            key={option.variantId}
            type="button"
            aria-pressed={current}
            aria-label={option.available ? option.size : `${option.size}, sold out`}
            disabled={!option.available && !current}
            onClick={() => onSelect(option.variantId)}
            className={cn(
              'h-11 cursor-pointer border text-sm transition-colors',
              current
                ? 'border-brown bg-brown text-ivory'
                : 'border-line bg-white text-brown hover:border-brown',
              'disabled:cursor-not-allowed disabled:text-sold-out disabled:line-through disabled:hover:border-line',
            )}
          >
            {option.size}
          </button>
        );
      })}
    </div>
  );
}

/**
 * "Size: M ▾": md+ opens a popover of the colour's sizes, mobile a bottom sheet. Choosing
 * one swaps the line's variant (updateLine with a new merchandise id).
 */
export function SizeSwitcher({
  line,
  disabled,
  onChange,
  className,
}: {
  line: CartLine;
  disabled?: boolean;
  onChange: (variantId: string) => void;
  /** Trigger styling (inline text on md+, a sand chip on mobile). */
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const isMobile = useIsMobile();
  const { merchandise: item } = line;

  const select = (variantId: string) => {
    setOpen(false);
    if (variantId !== item.variantId) onChange(variantId);
  };

  const trigger = (
    <button
      type="button"
      disabled={disabled || item.sizeOptions.length < 2}
      aria-label={`Size: ${item.size}. Change size`}
      className={cn(
        'inline-flex cursor-pointer items-center gap-1 disabled:cursor-default',
        className,
      )}
      onClick={isMobile ? () => setOpen(true) : undefined}
    >
      Size: {item.size}
      {item.sizeOptions.length > 1 ? (
        <ChevronDown className="size-3.5" strokeWidth={1.4} aria-hidden />
      ) : null}
    </button>
  );

  if (isMobile) {
    return (
      <>
        {trigger}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            aria-describedby={undefined}
            className="gap-4 px-5 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+24px)]"
          >
            <div className="flex items-center justify-between">
              <SheetTitle className="text-[13px] font-medium tracking-[0.22em] uppercase">
                Select size
              </SheetTitle>
              <SheetClose className="grid size-11 cursor-pointer place-items-center text-brown">
                <X className="size-5" strokeWidth={1.4} aria-hidden />
                <span className="sr-only">Close</span>
              </SheetClose>
            </div>
            <p className="text-sm text-brown-soft">
              {item.title} · {item.colour}
            </p>
            <SizeOptions line={line} onSelect={select} />
          </SheetContent>
        </Sheet>
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent aria-label={`Sizes for ${item.title}`} className="w-64">
        <p className="mb-3 text-xs font-medium tracking-[0.2em] uppercase">Change size</p>
        <SizeOptions line={line} onSelect={select} />
      </PopoverContent>
    </Popover>
  );
}
