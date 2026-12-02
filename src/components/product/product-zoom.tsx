'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import type { Image } from '@/lib/types';
import { cn } from '@/lib/utils';

import { ZoomableImage } from './zoomable-image';

type ProductZoomProps = {
  images: Image[];
  open: boolean;
  /** Image shown when the dialog opens. */
  startIndex: number;
  onOpenChange: (open: boolean) => void;
  /** Focus target on close (the gallery image that opened it). */
  onCloseAutoFocus: (event: Event) => void;
};

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Full-screen image zoom on night. Desktop: thumbnails left, image centre, close and
 * counter right. Tablet: close + counter on top, image with 80px margins, thumbnails below.
 * Mobile: top bar, full-bleed image, thumbnails below.
 * Swipe (scroll-snap track), arrow keys and thumbnails change the image; each slide zooms
 * (click / pinch / double-tap). Radix gives the focus trap, aria-modal and Esc.
 */
export function ProductZoom({
  images,
  open,
  startIndex,
  onOpenChange,
  onCloseAutoFocus,
}: ProductZoomProps) {
  const [index, setIndex] = React.useState(startIndex);
  const [zoomed, setZoomed] = React.useState(false);
  // State, not a ref: Radix mounts the portal a render later, and the observer must attach
  // once the track exists.
  const [track, setTrack] = React.useState<HTMLDivElement | null>(null);
  const slides = React.useRef<(HTMLLIElement | null)[]>([]);
  const thumbs = React.useRef<(HTMLButtonElement | null)[]>([]);

  // Each opening starts at the clicked image.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setIndex(startIndex);
  }

  const go = React.useCallback(
    (next: number, behavior: ScrollBehavior = reducedMotion() ? 'instant' : 'smooth') => {
      const clamped = Math.min(images.length - 1, Math.max(0, next));
      setIndex(clamped);
      track?.scrollTo({ left: clamped * track.clientWidth, behavior });
    },
    [images.length, track],
  );

  // Swipes (and programmatic scrolls) update the index from the slide in view.
  React.useEffect(() => {
    const root = track;
    if (!open || !root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setIndex(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { root, threshold: 0.6 },
    );
    slides.current.forEach((slide) => slide && observer.observe(slide));
    return () => observer.disconnect();
  }, [open, images, track]);

  // Each time the track mounts (every opening), jump to the clicked image without animating.
  React.useEffect(() => {
    if (track) track.scrollTo({ left: startIndex * track.clientWidth, behavior: 'instant' });
  }, [track, startIndex]);

  // Keep the active thumbnail in view.
  React.useEffect(() => {
    thumbs.current[index]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [index]);

  const onZoomedChange = React.useCallback((value: boolean) => setZoomed(value), []);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            // Focus the dialog itself (arrow keys work at once); the track effect positions it.
            (event.currentTarget as HTMLElement | null)?.focus();
          }}
          onCloseAutoFocus={onCloseAutoFocus}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') {
              event.preventDefault();
              go(index + 1);
            } else if (event.key === 'ArrowLeft') {
              event.preventDefault();
              go(index - 1);
            }
          }}
          className={cn(
            'fixed inset-0 z-(--z-drawer) grid bg-night text-ivory outline-none',
            // One column below lg (minmax(0,1fr): the slide track must not grow to its content).
            'grid-cols-[minmax(0,1fr)] grid-rows-[56px_minmax(0,1fr)_auto] md:grid-rows-[60px_minmax(0,1fr)_auto]',
            'lg:grid-cols-[80px_minmax(0,1fr)_80px] lg:grid-rows-1',
            'duration-(--duration-fast) ease-luxe data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
          )}
        >
          <DialogPrimitive.Title className="sr-only">Product images</DialogPrimitive.Title>

          {/* Counter + close: a top bar below lg, the right column (close on top) on lg. */}
          <div className="row-start-1 flex items-center justify-between pr-2 pl-4 md:pr-3 md:pl-5 lg:col-start-3 lg:flex-col-reverse lg:px-0 lg:py-5">
            <span className="text-sm tabular-nums lg:text-[13px]" aria-live="polite">
              {index + 1} / {images.length}
            </span>
            <DialogPrimitive.Close
              aria-label="Close zoom"
              className="grid size-11 cursor-pointer place-items-center text-ivory transition-colors duration-(--duration-fast) hover:text-gold-soft"
            >
              <X className="size-[22px]" strokeWidth={1.4} aria-hidden />
            </DialogPrimitive.Close>
          </div>

          <div
            ref={setTrack}
            className={cn(
              'row-start-2 scrollbar-none flex snap-x snap-mandatory md:mx-20',
              'lg:col-start-2 lg:row-start-1 lg:mx-0 lg:overflow-hidden lg:py-5',
              zoomed ? 'overflow-hidden' : 'overflow-x-auto',
            )}
          >
            <ul className="flex h-full w-full">
              {images.map((image, i) => (
                <li
                  key={`${image.label ?? image.alt}-${i}`}
                  ref={(el) => {
                    slides.current[i] = el;
                  }}
                  data-index={i}
                  aria-hidden={i !== index || undefined}
                  className="[container-type:size] grid h-full w-full shrink-0 snap-center place-items-center overflow-hidden"
                >
                  <ZoomableImage
                    image={image}
                    active={i === index}
                    onZoomedChange={onZoomedChange}
                  />
                </li>
              ))}
            </ul>
          </div>

          <ul
            aria-label="Images"
            className="row-start-3 scrollbar-none flex justify-center gap-2 overflow-x-auto px-4 pt-3 pb-5 md:p-4 lg:col-start-1 lg:row-start-1 lg:flex-col lg:items-center lg:overflow-y-auto lg:p-0"
          >
            {images.map((image, i) => (
              <li key={`thumb-${i}`} className="shrink-0">
                <button
                  ref={(el) => {
                    thumbs.current[i] = el;
                  }}
                  type="button"
                  aria-label={`Show image ${i + 1} of ${images.length}`}
                  aria-current={i === index || undefined}
                  onClick={() => go(i)}
                  className={cn(
                    'block w-12 cursor-pointer outline-offset-2 md:w-[52px]',
                    i === index ? 'outline-2 outline-gold' : 'opacity-70 hover:opacity-100',
                  )}
                >
                  <ImagePlaceholder
                    ratio="3/4"
                    image={image}
                    label=""
                    sizes="52px"
                    tone="dark"
                    decorative
                  />
                </button>
              </li>
            ))}
          </ul>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
