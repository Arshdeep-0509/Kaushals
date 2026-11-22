import Link from 'next/link';

import { QUICK_CATEGORY_CHIPS } from '@/lib/constants';
import { cn } from '@/lib/utils';

/** Mobile only: scrollable category pills under the hero. */
export function QuickCategoryChips() {
  return (
    <nav aria-label="Quick categories" className="border-b border-gold-soft md:hidden">
      <ul className="scrollbar-none flex snap-x gap-2 overflow-x-auto px-5 py-4">
        {QUICK_CATEGORY_CHIPS.map((chip) => (
          <li key={chip.href} className="shrink-0 snap-start">
            <Link
              href={chip.href}
              className={cn(
                'flex h-10 items-center rounded-pill border px-[18px] text-[13px] whitespace-nowrap transition-colors duration-(--duration-fast)',
                chip.active
                  ? 'border-brown bg-brown text-ivory hover:bg-ink hover:text-ivory'
                  : 'border-line text-brown hover:border-brown',
                chip.sale && 'text-sale hover:text-sale',
              )}
            >
              {chip.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
