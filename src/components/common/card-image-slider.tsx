'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import type { Image } from '@/lib/types';
import { cn } from '@/lib/utils';

import { ImagePlaceholder } from './image-placeholder';

type CardImageSliderProps = {
  images: Image[];
  sizes: string;
  /** id of the product name, so the arrows read "Next image, [Product name]". */
  describedBy: string;
  /** Classes for each image (the card's hover zoom). */
  imageClassName?: string;
};

const arrowClasses = cn(
  'absolute top-1/2 z-[2] inline-flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center text-brown',
  'opacity-0 transition-opacity duration-(--duration-fast) ease-luxe',
  'group-hover/card:opacity-100 focus-visible:opacity-100',
);

/**
 * Product images that slide on a hovered card (listing pages). Hovering slides to the
 * second photo (the back view); the arrows fade in on hover or keyboard focus and browse the
 * rest. The track moves with a transform only (instant under reduced motion). It wraps
 * around and returns to the first image when the pointer leaves.
 * Sits over the card's primary image, which keeps the frame's size.
 */
export function CardImageSlider({
  images,
  sizes,
  describedBy,
  imageClassName,
}: CardImageSliderProps) {
  const [index, setIndex] = React.useState(0);
  // Announce only arrow-driven changes, not the automatic hover swap.
  const [announce, setAnnounce] = React.useState(false);
  const count = images.length;
  const go = (step: number) => {
    setAnnounce(true);
    setIndex((i) => (i + step + count) % count);
  };

  const rootRef = React.useRef<HTMLDivElement>(null);

  /*
   * Hover is read from the whole card: its stretched link sits above the images, so the
   * slider itself never receives the pointer. Entering shows the second photo (the back
   * view); leaving returns to the first, unless a keyboard user is on the arrows.
   */
  React.useEffect(() => {
    const root = rootRef.current;
    const card = root?.closest('article');
    if (!root || !card || count < 2) return;

    const enter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') setIndex((i) => (i === 0 ? 1 : i));
    };
    const leave = () => {
      const focused = document.activeElement;
      if (focused && root.contains(focused) && focused.matches(':focus-visible')) return;
      setIndex(0);
      setAnnounce(false);
    };
    card.addEventListener('pointerenter', enter);
    card.addEventListener('pointerleave', leave);
    return () => {
      card.removeEventListener('pointerenter', enter);
      card.removeEventListener('pointerleave', leave);
    };
  }, [count]);

  return (
    <div ref={rootRef} className="absolute inset-0">
      <div
        className="flex h-full transition-[translate] duration-(--duration-slow) ease-luxe"
        style={{ translate: `${-index * 100}% 0` }}
      >
        {images.map((image, i) => (
          <div
            key={i}
            aria-hidden={i !== index || undefined}
            className="h-full w-full shrink-0 overflow-hidden"
          >
            <ImagePlaceholder
              ratio="3/4"
              image={image}
              sizes={sizes}
              tone={i === 0 ? 'light' : 'sand'}
              className={imageClassName}
            />
          </div>
        ))}
      </div>

      <button
        type="button"
        aria-label="Previous image"
        aria-describedby={describedBy}
        onClick={() => go(-1)}
        className={cn(arrowClasses, 'left-1')}
      >
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-ivory/90 shadow-menu">
          <ChevronLeft className="size-4" strokeWidth={1.4} aria-hidden />
        </span>
      </button>
      <button
        type="button"
        aria-label="Next image"
        aria-describedby={describedBy}
        onClick={() => go(1)}
        className={cn(arrowClasses, 'right-1')}
      >
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-ivory/90 shadow-menu">
          <ChevronRight className="size-4" strokeWidth={1.4} aria-hidden />
        </span>
      </button>

      <span className="sr-only" aria-live="polite">
        {announce ? `Image ${index + 1} of ${count}` : ''}
      </span>
    </div>
  );
}
