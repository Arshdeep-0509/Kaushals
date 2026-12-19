'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { WishlistButton } from '@/components/wishlist/wishlist-button';
import type { Image } from '@/lib/types';
import { cn } from '@/lib/utils';

import { useProduct } from './product-provider';
import { SharedImage } from '@/components/motion/shared-image';

/** The zoom (Radix dialog + gestures) loads on first open. */
const ProductZoom = dynamic(() => import('./product-zoom').then((m) => m.ProductZoom), {
  ssr: false,
});

const SIZES = '(min-width: 1024px) 30vw, (min-width: 768px) 420px, 100vw';

/** "Ivory · Back · 3:4" -> "Back". */
const viewName = (image: Image, index: number) =>
  image.label?.split(' · ')[1] ?? `image ${index + 1}`;

/**
 * Product images for the selected colour. One list, three layouts:
 * - lg: 2-column grid (an odd last image spans both columns, cropped 3:2);
 * - md: single column stack beside the buy panel;
 * - mobile: full-bleed scroll-snap carousel with badge, wishlist, dashes and "1 / 5".
 * Every image opens the zoom at its index. A colour change fades in the new set (300ms) and
 * returns the carousel to the first image. The first image is the page's LCP (preloaded).
 */
export function ProductGallery({ className }: { className?: string }) {
  const { product, colour, images, priceVariant } = useProduct();
  const [zoom, setZoom] = React.useState<{ open: boolean; index: number } | null>(null);
  const [active, setActive] = React.useState(0);
  const scroller = React.useRef<HTMLUListElement>(null);
  const items = React.useRef<(HTMLLIElement | null)[]>([]);
  const buttons = React.useRef<(HTMLButtonElement | null)[]>([]);

  // New colour: back to the first image, and fade the new set in. The first paint does not
  // fade (its first image is the LCP element).
  const [shownColour, setShownColour] = React.useState(colour);
  const [crossfade, setCrossfade] = React.useState(false);
  if (colour !== shownColour) {
    setShownColour(colour);
    setActive(0);
    setCrossfade(true);
  }
  React.useEffect(() => {
    scroller.current?.scrollTo({ left: 0, behavior: 'instant' });
  }, [colour]);

  // Mobile carousel: the slide mostly in view drives the dashes and the counter.
  React.useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { root, threshold: 0.6 },
    );
    items.current.forEach((item) => item && observer.observe(item));
    return () => observer.disconnect();
  }, [images]);

  const badge = product.badge === 'New' || product.badge === 'Sale' ? product.badge : null;

  return (
    <section aria-label="Product images" className={cn('relative min-w-0', className)}>
      <ul
        key={colour}
        ref={scroller}
        className={cn(
          'scrollbar-none flex snap-x snap-mandatory overflow-x-auto',
          'md:grid md:grid-cols-1 md:gap-2 md:overflow-visible lg:grid-cols-2',
          crossfade && 'animate-in duration-(--duration-base) ease-luxe fade-in-0',
        )}
      >
        {images.map((image, index) => (
          <li
            key={`${image.label ?? image.alt}-${index}`}
            ref={(el) => {
              items.current[index] = el;
            }}
            data-index={index}
            // An odd last image spans the lg grid, cropped 3:2 rather than a double-height 3:4.
            className="w-full shrink-0 snap-start md:w-auto lg:[&:last-child:nth-child(odd)]:col-span-2 lg:[&:last-child:nth-child(odd)>button>div]:aspect-[3/2]!"
          >
            <button
              ref={(el) => {
                buttons.current[index] = el;
              }}
              type="button"
              onClick={() => setZoom({ open: true, index })}
              className="relative block w-full cursor-zoom-in"
            >
              <SharedImage handle={product.handle} active={index === 0}>
                <ImagePlaceholder
                  ratio="3/4"
                  image={image}
                  sizes={SIZES}
                  priority={index === 0}
                  decorative
                />
              </SharedImage>
              {/* Name from hidden text, not aria-label: the placeholder caption stays visual. */}
              <span className="sr-only">Open {viewName(image, index)} image in zoom</span>
            </button>
          </li>
        ))}
      </ul>

      {/* Mobile overlays */}
      {badge ? (
        <span className="pointer-events-none absolute top-3.5 left-3.5 bg-ivory px-2.5 py-1 text-11 font-medium tracking-[0.16em] text-brown uppercase md:hidden">
          {badge}
        </span>
      ) : null}
      <WishlistButton
        handle={product.handle}
        surface="circle"
        options={{
          colour,
          price: priceVariant?.price.amount,
          available: product.variants.some((v) => v.available),
        }}
        className="absolute top-1.5 right-1.5 md:hidden"
      />
      {images.length > 1 ? (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-3.5 flex justify-center gap-1.5 md:hidden"
          >
            {images.map((image, index) => (
              <span
                key={`dash-${image.label ?? index}`}
                className={cn(
                  'h-[3px] transition-colors duration-(--duration-base) ease-luxe',
                  index === active ? 'w-[18px] bg-brown' : 'w-2 bg-brown/35',
                )}
              />
            ))}
          </div>
          <span
            aria-hidden
            className="pointer-events-none absolute right-3.5 bottom-2.5 bg-ivory/90 px-2 py-0.5 text-xs text-brown tabular-nums md:hidden"
          >
            {active + 1} / {images.length}
          </span>
        </>
      ) : null}

      {zoom ? (
        <ProductZoom
          images={images}
          open={zoom.open}
          startIndex={zoom.index}
          onOpenChange={(open) => setZoom((z) => (z ? { ...z, open } : z))}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            buttons.current[zoom.index]?.focus();
          }}
        />
      ) : null}
    </section>
  );
}
