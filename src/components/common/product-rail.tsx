'use client';

import * as React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import { cn } from '@/lib/utils';

type ItemBasis = { base: string; md?: string; lg?: string };

type ProductRailProps = {
  children: React.ReactNode;
  /** Accessible name for the scroll region, e.g. "New arrivals". */
  label: string;
  /** Width of each item, as a CSS length per breakpoint. */
  itemBasis?: ItemBasis;
  /** Prev/next buttons on desktop. Touch and trackpads always scroll natively. */
  arrows?: boolean;
  className?: string;
  /** Extra classes for the scrolling list, e.g. a different gap. */
  trackClassName?: string;
};

const DEFAULT_BASIS: ItemBasis = { base: '60%', md: '36%', lg: '25%' };

/*
 * Native horizontal scroller with scroll-snap. Full-bleed: its side padding (and scroll
 * padding) equals the container gutter, so the first card lines up with page content.
 */
export function ProductRail({
  children,
  label,
  itemBasis = DEFAULT_BASIS,
  arrows = true,
  className,
  trackClassName,
}: ProductRailProps) {
  const trackRef = React.useRef<HTMLUListElement>(null);
  const [edges, setEdges] = React.useState({ start: true, end: false });

  const updateEdges = React.useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const start = el.scrollLeft <= 2;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  React.useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const observer = new ResizeObserver(updateEdges);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateEdges]);

  const scroll = (direction: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
  };

  const style = {
    '--rail-base': itemBasis.base,
    '--rail-md': itemBasis.md ?? itemBasis.base,
    '--rail-lg': itemBasis.lg ?? itemBasis.md ?? itemBasis.base,
  } as React.CSSProperties;

  const arrowClasses =
    'inline-flex size-12 cursor-pointer items-center justify-center rounded-full border border-brown text-brown transition-colors duration-(--duration-fast) hover:bg-brown hover:text-ivory disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-brown';

  return (
    <div className={cn('group/rail relative w-full min-w-0', className)} style={style}>
      {arrows ? (
        <div className="container-site mb-4 hidden justify-end gap-3 opacity-0 transition-opacity duration-(--duration-base) ease-luxe group-focus-within/rail:opacity-100 group-hover/rail:opacity-100 lg:flex">
          <button
            type="button"
            className={arrowClasses}
            onClick={() => scroll(-1)}
            disabled={edges.start}
            aria-label={`Scroll ${label} back`}
          >
            <ArrowLeft className="size-[18px]" strokeWidth={1.4} aria-hidden />
          </button>
          <button
            type="button"
            className={arrowClasses}
            onClick={() => scroll(1)}
            disabled={edges.end}
            aria-label={`Scroll ${label} forward`}
          >
            <ArrowRight className="size-[18px]" strokeWidth={1.4} aria-hidden />
          </button>
        </div>
      ) : null}

      <ul
        ref={trackRef}
        aria-label={label}
        // The list is the scroll container; focusable so keyboard users can scroll it.
        tabIndex={0}
        onScroll={updateEdges}
        className={cn(
          'scrollbar-none flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain',
          'gap-2.5 md:gap-4 lg:gap-6',
          'scroll-px-5 px-5 md:scroll-px-8 md:px-8',
          'lg:scroll-px-[max(2.5rem,calc((100%-1440px)/2+2.5rem))] lg:px-[max(2.5rem,calc((100%-1440px)/2+2.5rem))]',
          trackClassName,
        )}
      >
        {React.Children.map(children, (child) =>
          child == null || child === false ? null : (
            <li className="min-w-0 shrink-0 grow-0 basis-(--rail-base) snap-start md:basis-(--rail-md) lg:basis-(--rail-lg)">
              {child}
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
