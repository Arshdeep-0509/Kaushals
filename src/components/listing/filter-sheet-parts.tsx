'use client';

import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { SheetClose, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

/* Pieces shared by the tablet filter drawer, the mobile filter sheet and the sort sheet. */

export const sheetTitleClasses = 'text-[13px] font-medium tracking-[0.22em] text-brown uppercase';

/** Title bar: uppercase title on the left, 44px close button on the right. */
export function SheetTopBar({
  title,
  closeLabel,
  className,
}: {
  title: string;
  closeLabel: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-between border-b border-gold-soft pr-2',
        className,
      )}
    >
      <SheetTitle className={sheetTitleClasses}>{title}</SheetTitle>
      <SheetClose className="inline-flex size-11 cursor-pointer items-center justify-center text-brown transition-colors duration-(--duration-fast) ease-luxe hover:bg-sand">
        <X className="size-5" strokeWidth={1.4} aria-hidden />
        <span className="sr-only">{closeLabel}</span>
      </SheetClose>
    </div>
  );
}

/** The staged total; fades in each time the number changes. */
export function AnimatedCount({ value, counting }: { value: number; counting: boolean }) {
  return (
    <span
      key={value}
      className={cn(
        'inline-block animate-in tabular-nums duration-(--duration-fast) ease-luxe fade-in-0',
        counting && 'opacity-60',
      )}
    >
      {value}
    </span>
  );
}

/** Sticky footer: "Clear all" (outline) | apply (primary), 52px each, half width. */
export function SheetFooterActions({
  onClear,
  onApply,
  children,
  announcement,
  busy,
  className,
}: {
  onClear: () => void;
  onApply: () => void;
  /** Apply label with the animated count; its text is the button's accessible name. */
  children: React.ReactNode;
  /** Read out politely when the staged total changes, e.g. "Show 12 items". */
  announcement: string;
  /** A staged count is in flight: the number on the button is the previous one. */
  busy: boolean;
  className?: string;
}) {
  const label = 'h-[52px] flex-1 px-3 text-[13px] font-medium tracking-[0.2em] uppercase';
  return (
    <div className={cn('flex shrink-0 gap-3 border-t border-gold-soft bg-white', className)}>
      <Button variant="outline" onClick={onClear} className={cn(label, 'bg-white')}>
        Clear all
      </Button>
      <Button onClick={onApply} aria-busy={busy || undefined} className={label}>
        {children}
      </Button>
      <span className="sr-only" aria-live="polite">
        {busy ? '' : announcement}
      </span>
    </div>
  );
}
