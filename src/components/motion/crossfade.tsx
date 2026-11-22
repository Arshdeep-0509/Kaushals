'use client';

import * as React from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';

import { cn } from '@/lib/utils';

import { DURATION, EASE } from './presets';
import { useReducedMotionSafe } from './use-reduced-motion-safe';

const KEN_BURNS_SECONDS = 7;
const KEN_BURNS_SCALE = 1.06;

type CrossfadeProps = {
  /** Changing this crossfades to the new children. */
  activeKey: string | number;
  children: React.ReactNode;
  /** Very slow zoom on the active slide. Off under reduced motion. */
  kenBurns?: boolean;
  /** Give the box its size (e.g. an aspect ratio); slides fill it. */
  className?: string;
};

/**
 * Hero slideshow crossfade: the incoming slide fades in over the outgoing one (1.2s), and
 * the active slide drifts from scale 1 to 1.06 over 7s. Transform and opacity only.
 */
export function Crossfade({ activeKey, children, kenBurns = true, className }: CrossfadeProps) {
  const { reduced } = useReducedMotionSafe();
  const fade = { duration: reduced ? 0.01 : DURATION.hero, ease: EASE };
  const drift = kenBurns && !reduced;

  return (
    <div className={cn('relative overflow-hidden', className)}>
      <AnimatePresence mode="sync" initial={false}>
        <m.div
          key={activeKey}
          className="absolute inset-0"
          // Incoming slide sits on top and fades in; the outgoing one stays opaque beneath
          // until it is removed, so the background never shows through mid-fade.
          initial={{ opacity: 0, zIndex: 1 }}
          animate={{ opacity: 1, zIndex: 1, transition: fade }}
          exit={{ opacity: 1, zIndex: 0, transition: fade }}
        >
          <m.div
            className="size-full"
            initial={{ scale: 1 }}
            animate={{ scale: drift ? KEN_BURNS_SCALE : 1 }}
            transition={drift ? { duration: KEN_BURNS_SECONDS, ease: 'linear' } : { duration: 0 }}
          >
            {children}
          </m.div>
        </m.div>
      </AnimatePresence>
    </div>
  );
}
