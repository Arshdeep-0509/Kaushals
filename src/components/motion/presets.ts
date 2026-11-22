import { stagger, type Transition, type Variants } from 'motion/react';

import { duration as tokenDuration, easeLuxe } from '@/lib/design-tokens';

/*
 * Kaushal's motion presets. Calm and editorial: opacity plus a small translate, long
 * ease-out, no springs or overshoot, transform/opacity only. Every variant uses the state
 * names `hidden` and `show`, so parents and children coordinate by name.
 */

export const EASE = [...easeLuxe] as [number, number, number, number];

export const DURATION = {
  fast: tokenDuration.fast, // 0.2
  base: tokenDuration.base, // 0.3
  slow: tokenDuration.slow, // 0.6
  hero: 1.2,
} as const;

/** Longest time from the first to the last item starting in a stagger. */
export const MAX_STAGGER_SPAN = 0.6;

/** Duration used for every animation when reduced motion is on: effectively instant. */
const INSTANT = 0.01;

export type MotionPresets = {
  reduced: boolean;
  fadeUp: Variants;
  fadeIn: Variants;
  revealImage: Variants;
  staggerContainer: (interval?: number, delay?: number) => Variants;
  slideInRight: Variants;
  slideInLeft: Variants;
  slideUp: Variants;
  heroText: Variants;
  heroTextItem: Variants;
  /** Mega menu panel: fade + y -8 → 0. */
  dropDown: Variants;
  /** Items inside menus and panels: fade + y 6 → 0, 300ms. */
  menuItem: Variants;
  page: {
    initial: { opacity: number; y?: number };
    animate: { opacity: number; y?: number };
    transition: Transition;
  };
};

function createPresets(reduced: boolean): MotionPresets {
  const t = (seconds: number, extra: Transition = {}): Transition => ({
    duration: reduced ? INSTANT : seconds,
    ease: EASE,
    ...extra,
  });
  // Under reduced motion every offset collapses to the resting value.
  const y = (px: number) => (reduced ? 0 : px);
  const x = (value: string) => (reduced ? '0%' : value);
  const scale = (value: number) => (reduced ? 1 : value);

  const fadeUpWith = (offset: number, seconds: number): Variants => ({
    hidden: { opacity: 0, y: y(offset) },
    show: { opacity: 1, y: 0, transition: t(seconds) },
  });

  const container = (interval = 0.08, delay = 0): Variants => ({
    hidden: {},
    show: {
      transition: {
        delayChildren: reduced ? 0 : stagger(interval, { startDelay: delay }),
      },
    },
  });

  return {
    reduced,
    fadeUp: fadeUpWith(24, DURATION.slow),
    fadeIn: {
      hidden: { opacity: 0 },
      show: { opacity: 1, transition: t(DURATION.slow) },
    },
    revealImage: {
      hidden: { opacity: 0, scale: scale(1.04) },
      show: { opacity: 1, scale: 1, transition: t(1.0) },
    },
    staggerContainer: container,
    slideInRight: {
      hidden: { x: x('100%') },
      show: { x: '0%', transition: t(DURATION.base) },
    },
    slideInLeft: {
      hidden: { x: x('-100%') },
      show: { x: '0%', transition: t(DURATION.base) },
    },
    slideUp: {
      hidden: { y: reduced ? '0%' : '100%' },
      show: { y: '0%', transition: t(DURATION.base) },
    },
    heroText: container(0.12),
    heroTextItem: fadeUpWith(32, DURATION.slow),
    dropDown: {
      hidden: { opacity: 0, y: y(-8) },
      show: { opacity: 1, y: 0, transition: t(DURATION.fast) },
    },
    menuItem: fadeUpWith(6, DURATION.base),
    page: {
      initial: reduced ? { opacity: 0 } : { opacity: 0, y: 8 },
      animate: reduced ? { opacity: 1 } : { opacity: 1, y: 0 },
      transition: t(0.4),
    },
  };
}

export const PRESETS = createPresets(false);
export const REDUCED_PRESETS = createPresets(true);

/** Stagger interval capped so the last of `count` items starts within MAX_STAGGER_SPAN. */
export function cappedStagger(interval: number, count: number) {
  if (count <= 1) return interval;
  return Math.min(interval, MAX_STAGGER_SPAN / (count - 1));
}
