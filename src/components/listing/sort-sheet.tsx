'use client';

import * as React from 'react';

import { useSheetHistory } from '@/hooks/use-sheet-history';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { SORT_OPTIONS, type SortKey } from '@/lib/listing/sort';
import { setSort } from '@/lib/listing/state';
import { cn } from '@/lib/utils';

import { SheetTopBar } from './filter-sheet-parts';
import { useListing } from './listing-provider';

/**
 * Mobile sort: a bottom sheet with six 54px radio rows. Choosing one applies it at once
 * and closes the sheet. Arrow keys move between rows; Enter or Space chooses.
 */
export function SortSheet({
  open,
  onOpenChange,
  returnFocusRef,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The Sort button: focus returns to it on close. */
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const listing = useListing();
  const release = useSheetHistory(open, () => onOpenChange(false));
  const rows = React.useRef<(HTMLButtonElement | null)[]>([]);
  const current = listing.state.sort;

  const close = () => {
    release('back');
    onOpenChange(false);
  };

  const choose = (sort: SortKey) => {
    if (sort === current) {
      close();
      return;
    }
    release('reuse');
    listing.update((s) => setSort(s, sort), 'replace');
    onOpenChange(false);
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    rows.current[(index + step + SORT_OPTIONS.length) % SORT_OPTIONS.length]?.focus();
  };

  return (
    <Sheet open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          returnFocusRef.current?.focus();
        }}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          rows.current[SORT_OPTIONS.findIndex((o) => o.value === current)]?.focus();
        }}
        className="pb-[calc(env(safe-area-inset-bottom)+16px)]"
      >
        <SheetTopBar
          title="Sort by"
          closeLabel="Close sort"
          className="mt-2.5 pb-2 pl-5 [&_h2]:leading-none"
        />
        <div role="radiogroup" aria-label="Sort by" className="flex flex-col py-1">
          {SORT_OPTIONS.map((option, index) => {
            const checked = option.value === current;
            return (
              <button
                key={option.value}
                ref={(el) => {
                  rows.current[index] = el;
                }}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                onClick={() => choose(option.value)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={cn(
                  'flex min-h-[54px] cursor-pointer items-center justify-between px-5 text-left text-[15px] text-brown outline-offset-[-2px]',
                  checked ? 'bg-ivory font-medium' : 'bg-white',
                )}
              >
                {option.label}
                <span
                  aria-hidden
                  className="grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-brown"
                >
                  <span className={cn('size-2.5 rounded-full', checked && 'bg-brown')} />
                </span>
              </button>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
