'use client';

import * as React from 'react';
import { useReducedMotion } from 'motion/react';

import { PRESETS, REDUCED_PRESETS, type MotionPresets } from './presets';

/**
 * Lets a subtree force reduced motion on or off regardless of the OS setting
 * (used by the /styleguide toggle). `null` follows the OS.
 */
export const ReducedMotionOverride = React.createContext<boolean | null>(null);

export function MotionPreference({
  reduced,
  children,
}: {
  reduced: boolean | null;
  children: React.ReactNode;
}) {
  return (
    <ReducedMotionOverride.Provider value={reduced}>{children}</ReducedMotionOverride.Provider>
  );
}

/**
 * Motion presets that respect prefers-reduced-motion: with it on, every x/y/scale offset
 * is removed and durations drop to 0.01s, leaving instant opacity changes only.
 */
export function useReducedMotionSafe(): MotionPresets {
  const osReduced = useReducedMotion();
  const override = React.useContext(ReducedMotionOverride);
  const reduced = override ?? osReduced ?? false;
  return reduced ? REDUCED_PRESETS : PRESETS;
}
