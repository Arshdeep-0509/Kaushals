/*
 * Reference list of this folder's components. Import from the component's own file:
 * a barrel import pulls every 'use client' module it re-exports into the page bundle
 * (enforced by ESLint).
 */
/*
 * Motion system. These components are the only client boundaries for motion: section
 * components stay server components and wrap their content in them.
 */
export { Crossfade } from './crossfade';
export { ImageReveal } from './image-reveal';
export {
  DURATION,
  EASE,
  MAX_STAGGER_SPAN,
  PRESETS,
  REDUCED_PRESETS,
  cappedStagger,
  type MotionPresets,
} from './presets';
export { Reveal, type MotionTag, type RevealVariant } from './reveal';
export { Stagger, StaggerItem } from './stagger';
export {
  MotionPreference,
  ReducedMotionOverride,
  useReducedMotionSafe,
} from './use-reduced-motion-safe';
