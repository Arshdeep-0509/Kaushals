'use client';

import * as React from 'react';
import Link from 'next/link';
import { getImageProps } from 'next/image';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { Crossfade } from '@/components/motion/crossfade';
import { useReducedMotionSafe } from '@/components/motion/use-reduced-motion-safe';
import { Button } from '@/components/ui/button';
import { breakpoints } from '@/lib/design-tokens';
import type { HeroSlide, ResponsiveMedia } from '@/lib/types';
import { cn } from '@/lib/utils';

const AUTOPLAY_MS = 6000;
const SWIPE_THRESHOLD = 40;

/* ------------------------------------------------------------------ Media */

/** Art-directed media for one slide: one download per device, never all three. */
function HeroMedia({ media, priority }: { media: ResponsiveMedia; priority: boolean }) {
  const { desktop, tablet, mobile } = media;

  if (media.type === 'video' && desktop.url) {
    // Real video: muted, looped, inline, with the mobile crop as poster.
    return (
      <video
        className="absolute inset-0 size-full object-cover"
        src={desktop.url}
        poster={mobile.url ?? undefined}
        muted
        loop
        playsInline
        autoPlay
        preload={priority ? 'auto' : 'none'}
        aria-label={desktop.alt}
      />
    );
  }

  if (desktop.url && tablet.url && mobile.url) {
    const common = { alt: desktop.alt, fill: true, preload: priority, sizes: '100vw' } as const;
    const { props: d } = getImageProps({ ...common, src: desktop.url });
    const { props: t } = getImageProps({ ...common, src: tablet.url });
    const { props: m } = getImageProps({ ...common, src: mobile.url });
    return (
      <picture>
        <source media={`(min-width: ${breakpoints.lg}px)`} srcSet={d.srcSet} />
        <source media={`(min-width: ${breakpoints.md}px)`} srcSet={t.srcSet} />
        {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from getImageProps */}
        <img {...m} className="object-cover" />
      </picture>
    );
  }

  // Placeholders until photography exists: one per breakpoint, CSS picks the visible one.
  // Captions sit above the text block, as in the blueprints (160px mobile, 120px tablet).
  const fill = 'absolute inset-0 size-full';
  return (
    <>
      <ImagePlaceholder
        ratio="4/5"
        tone="dark"
        label={mobile.label}
        className={cn(fill, 'md:hidden [&>[role=img]]:pb-40')}
      />
      <ImagePlaceholder
        ratio="4/5"
        tone="dark"
        label={tablet.label}
        className={cn(fill, 'hidden md:block lg:hidden [&>[role=img]]:pb-30')}
      />
      <ImagePlaceholder
        ratio="16/9"
        tone="dark"
        label={desktop.label}
        className={cn(fill, 'hidden lg:block')}
      />
    </>
  );
}

/* --------------------------------------------------------------- Helpers */

function subscribeVisibility(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}

/** True while the browser tab is hidden. */
function useDocumentHidden() {
  return React.useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === 'hidden',
    () => false,
  );
}

const pad = (n: number) => String(n).padStart(2, '0');

const roundButton =
  'grid size-12 shrink-0 cursor-pointer place-items-center rounded-full border border-ivory/70 text-ivory transition-colors duration-(--duration-fast) hover:bg-ivory hover:text-brown';

/** CSS heroText: each line rises in 0.12s after the previous one. Replays when `key` changes. */
const rise = (step: number) =>
  cn(
    'animate-hero-text motion-reduce:animate-none',
    ['', '[animation-delay:120ms]', '[animation-delay:240ms]', '[animation-delay:360ms]'][step],
  );

/* --------------------------------------------------------------- Carousel */

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const count = slides.length;
  const { reduced } = useReducedMotionSafe();
  const tabHidden = useDocumentHidden();
  const [index, setIndex] = React.useState(0);
  const [hovered, setHovered] = React.useState(false);
  const [focusWithin, setFocusWithin] = React.useState(false);
  const [userPaused, setUserPaused] = React.useState(false);
  const [announce, setAnnounce] = React.useState(false);
  const pointer = React.useRef<{ x: number; y: number } | null>(null);

  const autoplay = count > 1 && !reduced && !userPaused;
  const paused = !autoplay || hovered || focusWithin || tabHidden;

  // Restarts on every slide change, so a manual change gets a full 6s too.
  React.useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [paused, index, count]);

  const show = (next: number) => {
    setAnnounce(true);
    setIndex(((next % count) + count) % count);
  };

  const slide = slides[index] ?? slides[0];
  if (!slide) return null;

  return (
    // Height: the viewport below the 36px announcement bar, capped per breakpoint, so the CTA
    // stays visible on short screens (landscape phones, small laptops).
    <section
      aria-roledescription="carousel"
      aria-label="Featured collections"
      className="relative h-[min(700px,calc(100svh-2.25rem))] touch-pan-y overflow-hidden bg-espresso text-ivory md:h-[min(900px,calc(100svh-2.25rem))] lg:h-[min(820px,calc(100svh-2.25rem))]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocusWithin(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setFocusWithin(false);
      }}
      onPointerDown={(event) => {
        if (event.pointerType === 'mouse') return;
        pointer.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        const start = pointer.current;
        pointer.current = null;
        if (!start || count < 2) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy)) {
          show(dx < 0 ? index + 1 : index - 1);
        }
      }}
      onPointerCancel={() => {
        pointer.current = null;
      }}
    >
      <div
        role="group"
        aria-roledescription="slide"
        aria-label={`${index + 1} of ${count}`}
        className="absolute inset-0"
      >
        <Crossfade activeKey={slide.id} className="absolute inset-0">
          <HeroMedia media={slide.media} priority={index === 0} />
        </Crossfade>

        {/* Legibility gradient over the media. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[1] bg-linear-to-t from-night/55 to-transparent to-55%"
        />

        <div className="absolute inset-x-0 bottom-0 z-[2]">
          <div className="container-site flex flex-col gap-3.5 pb-7 md:gap-4.5 md:pb-12 lg:gap-5 lg:pb-18 short:gap-2 short:pb-5">
            {/* Keyed on the slide so the rise animation replays on every change. */}
            <div key={slide.id} className="flex flex-col gap-3.5 md:gap-4.5 lg:gap-5 short:gap-2">
              <p
                className={cn(
                  'text-[11px] font-medium tracking-[0.28em] uppercase md:text-xs md:tracking-[0.3em]',
                  rise(0),
                )}
              >
                {slide.eyebrow}
              </p>
              <h1
                className={cn(
                  'max-w-[560px] text-display lg:max-w-[640px] short:max-w-[520px] short:text-[34px]',
                  rise(1),
                )}
              >
                {slide.title}
              </h1>
              <p
                className={cn(
                  'max-w-[460px] text-[15px] leading-[1.55] text-ivory/90 md:text-[17px] md:leading-[1.6] lg:max-w-[480px] short:hidden',
                  rise(2),
                )}
              >
                {slide.subtitle}
              </p>
            </div>

            <div
              className={cn(
                'flex flex-col gap-1 pt-1.5 md:flex-row md:items-center md:justify-between md:gap-6 md:pt-2',
                rise(3),
              )}
            >
              <div className="flex flex-wrap items-center gap-7">
                <Button
                  asChild
                  variant="ivory"
                  className="h-13 w-full md:h-14 md:w-auto md:px-[34px]"
                >
                  <Link href={slide.ctaHref}>{slide.ctaLabel}</Link>
                </Button>
                {slide.secondaryLabel && slide.secondaryHref ? (
                  <Link
                    href={slide.secondaryHref}
                    className="hidden min-h-11 items-center text-label text-ivory underline underline-offset-[6px] hover:text-gold-soft lg:inline-flex"
                  >
                    {slide.secondaryLabel}
                  </Link>
                ) : null}
              </div>

              {count > 1 ? (
                <div className="flex items-center justify-between gap-3.5 md:justify-end lg:gap-5">
                  {/* Mobile: slide dots */}
                  <div className="-ml-3 flex md:hidden">
                    {slides.map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-label={`Show slide ${i + 1}`}
                        aria-current={i === index ? 'true' : undefined}
                        onClick={() => show(i)}
                        className="grid size-11 cursor-pointer place-items-center"
                      >
                        <span
                          className={cn(
                            'block h-0.5 bg-ivory transition-[width,opacity] duration-(--duration-base)',
                            i === index ? 'w-7' : 'w-3 opacity-50',
                          )}
                        />
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3.5 lg:gap-5">
                    <span
                      aria-hidden
                      className="font-display text-[15px] tracking-[0.08em] md:text-[17px] lg:text-lg"
                    >
                      {pad(index + 1)} <span className="opacity-70">/ {pad(count)}</span>
                    </span>

                    {/* Desktop: progress bars (also buttons) */}
                    <div className="hidden items-center gap-2 lg:flex">
                      {slides.map((s, i) => (
                        <button
                          key={s.id}
                          type="button"
                          aria-label={`Show slide ${i + 1}`}
                          aria-current={i === index ? 'true' : undefined}
                          onClick={() => show(i)}
                          className="flex h-11 cursor-pointer items-center"
                        >
                          <span
                            className={cn(
                              'block h-0.5 bg-ivory transition-[width,opacity] duration-(--duration-base) ease-luxe',
                              i === index ? 'w-12' : 'w-6 opacity-45',
                            )}
                          />
                        </button>
                      ))}
                    </div>

                    {!reduced ? (
                      <button
                        type="button"
                        aria-label={userPaused ? 'Play slideshow' : 'Pause slideshow'}
                        onClick={() => setUserPaused((p) => !p)}
                        className="grid size-11 cursor-pointer place-items-center text-ivory/80 hover:text-ivory"
                      >
                        {userPaused ? (
                          <Play className="size-4" strokeWidth={1.4} aria-hidden />
                        ) : (
                          <Pause className="size-4" strokeWidth={1.4} aria-hidden />
                        )}
                      </button>
                    ) : null}

                    <div className="hidden gap-3.5 md:flex">
                      <button
                        type="button"
                        aria-label="Previous slide"
                        onClick={() => show(index - 1)}
                        className={roundButton}
                      >
                        <ArrowLeft className="size-[18px]" strokeWidth={1.4} aria-hidden />
                      </button>
                      <button
                        type="button"
                        aria-label="Next slide"
                        onClick={() => show(index + 1)}
                        className={roundButton}
                      >
                        <ArrowRight className="size-[18px]" strokeWidth={1.4} aria-hidden />
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Announces only changes the user made, never autoplay. */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce ? `Slide ${index + 1} of ${count}: ${slide.title}` : ''}
      </p>
    </section>
  );
}
