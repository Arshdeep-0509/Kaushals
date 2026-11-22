'use client';

import { Search } from 'lucide-react';

import { cn } from '@/lib/utils';

import { useUI } from './ui-provider';

/**
 * Looks like a search field, opens the SearchOverlay. Mobile/tablet: bordered white box.
 * Desktop: underline field with a search icon on the right (404 artboards).
 */
export function SearchFieldButton({ className }: { className?: string }) {
  const ui = useUI();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => ui.openOverlay('search')}
      className={cn(
        'flex h-13 w-full cursor-pointer items-center gap-3 border border-line bg-white px-4 text-left text-[15px] text-brown-soft md:h-[54px] md:text-base',
        'lg:h-12 lg:max-w-[480px] lg:flex-row-reverse lg:justify-between lg:border-0 lg:border-b lg:border-brown lg:bg-transparent lg:px-0',
        className,
      )}
    >
      <Search className="size-5 shrink-0 text-brown" strokeWidth={1.4} aria-hidden />
      <span>Search kurti, lehenga, saree…</span>
    </button>
  );
}
