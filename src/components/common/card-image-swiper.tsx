'use client';

import * as React from 'react';

import type { Image } from '@/lib/types';
import { cn } from '@/lib/utils';

import { ImagePlaceholder } from './image-placeholder';

type CardImageSwiperProps = {
  images: Image[];
  sizes: string;
};

/**
 * Product images to swipe on a card in a grid (touch screens; CardImageSlider is the hover
 * version). A native scroll-snap track, so vertical swipes still scroll the page and a swipe
 * never counts as a tap. Render it inside the card's stretched link: a tap anywhere on it
 * opens the product. Later images load once the card is first touched.
 *
 * Hidden from assistive tech: the card's primary image below it is the one announced, and
 * the product page has them all.
 */
export function CardImageSwiper({ images, sizes }: CardImageSwiperProps) {
  const [index, setIndex] = React.useState(0);
  const [touched, setTouched] = React.useState(false);

  const updateIndex = (event: React.UIEvent<HTMLSpanElement>) => {
    const { scrollLeft, clientWidth } = event.currentTarget;
    if (clientWidth === 0) return;
    setTouched(true);
    setIndex(Math.min(images.length - 1, Math.max(0, Math.round(scrollLeft / clientWidth))));
  };

  return (
    <span aria-hidden className="relative block aspect-[3/4] w-full">
      <span
        data-card-swiper
        onPointerDown={() => setTouched(true)}
        onScroll={updateIndex}
        className="scrollbar-none flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {images.map((image, i) => (
          <span
            key={i}
            className="relative block size-full shrink-0 snap-start snap-always bg-sand"
          >
            {i === 0 || touched ? (
              <ImagePlaceholder
                ratio="3/4"
                image={image}
                sizes={sizes}
                tone={i === 0 ? 'light' : 'sand'}
                label=""
                decorative
              />
            ) : null}
            {!image.url && (i === 0 || touched) ? (
              // Generated content, so the caption is not read as part of the link's text.
              <span
                data-caption={image.label ?? image.alt}
                className="absolute inset-x-4 top-1/2 mt-5 text-center text-11 leading-snug tracking-[0.18em] text-placeholder-ink uppercase before:content-[attr(data-caption)]"
              />
            ) : null}
          </span>
        ))}
      </span>

      <span className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center">
        <span className="flex gap-1.5 rounded-full bg-ivory/90 px-2 py-1.5">
          {images.map((_, i) => (
            <span
              key={i}
              data-active={i === index || undefined}
              className={cn(
                'size-1.5 rounded-full transition-colors duration-(--duration-fast) ease-luxe',
                i === index ? 'bg-brown' : 'bg-brown/30',
              )}
            />
          ))}
        </span>
      </span>
    </span>
  );
}
