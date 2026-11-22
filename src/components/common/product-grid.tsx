import * as React from 'react';

import { cn } from '@/lib/utils';

type Columns = {
  base?: 1 | 2;
  md?: 2 | 3 | 4;
  lg?: 3 | 4 | 5;
};

type ProductGridProps = {
  children: React.ReactNode;
  /** Override the 2 / 3 / 4 column default. */
  columns?: Columns;
  className?: string;
  /** Per-item classes, e.g. to show some items only at one breakpoint. */
  itemClassName?: (index: number) => string | undefined;
  'aria-label'?: string;
};

// Static class strings so Tailwind can see them.
const baseCols = { 1: 'grid-cols-1', 2: 'grid-cols-2' } as const;
const mdCols = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-4' } as const;
const lgCols = { 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5' } as const;

/** Product list grid: 2 cols (10/24 gap) · md 3 cols (16/32) · lg 4 cols (24/40). */
export function ProductGrid({
  children,
  columns,
  className,
  itemClassName,
  ...props
}: ProductGridProps) {
  const { base = 2, md = 3, lg = 4 } = columns ?? {};

  return (
    <ul
      className={cn(
        'grid gap-x-2.5 gap-y-6 md:gap-x-4 md:gap-y-8 lg:gap-x-6 lg:gap-y-10',
        baseCols[base],
        mdCols[md],
        lgCols[lg],
        className,
      )}
      {...props}
    >
      {React.Children.map(children, (child, index) =>
        child == null || child === false ? null : (
          <li className={cn('min-w-0', itemClassName?.(index))}>{child}</li>
        ),
      )}
    </ul>
  );
}
