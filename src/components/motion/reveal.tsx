'use client';

import * as React from 'react';
import { motion, type Variants } from 'motion/react';

import { useReducedMotionSafe } from './use-reduced-motion-safe';

/* Static map so each tag is a stable motion component. */
const TAGS = {
  div: motion.div,
  section: motion.section,
  article: motion.article,
  header: motion.header,
  nav: motion.nav,
  footer: motion.footer,
  figure: motion.figure,
  li: motion.li,
  ul: motion.ul,
  p: motion.p,
  span: motion.span,
} as const;

export type MotionTag = keyof typeof TAGS;

export type RevealVariant = 'fadeUp' | 'fadeIn' | 'revealImage' | 'menuItem';

/** Trigger the "show" state when ~20% is visible, a little before the bottom edge. */
export const VIEWPORT_MARGIN = '0px 0px -10% 0px';

/** Adds a start delay to a variant's `show` transition. */
export function withDelay(variants: Variants, delay: number): Variants {
  if (!delay) return variants;
  const show = variants.show;
  if (!show || typeof show === 'function') return variants;
  return { ...variants, show: { ...show, transition: { ...show.transition, delay } } };
}

type RevealProps = {
  as?: MotionTag;
  variant?: RevealVariant;
  delay?: number;
  /** Animate only the first time it enters the viewport. */
  once?: boolean;
  /** Fraction visible before it triggers. */
  amount?: number;
  className?: string;
  children?: React.ReactNode;
  id?: string;
  'aria-labelledby'?: string;
  'aria-label'?: string;
};

/** Fades (and lifts) its content in when it scrolls into view. */
export function Reveal({
  as = 'div',
  variant = 'fadeUp',
  delay = 0,
  once = true,
  amount = 0.2,
  children,
  ...props
}: RevealProps) {
  const presets = useReducedMotionSafe();
  const Tag = TAGS[as];
  const variants = React.useMemo(
    () => withDelay(presets[variant], presets.reduced ? 0 : delay),
    [presets, variant, delay],
  );

  return (
    <Tag
      initial="hidden"
      whileInView="show"
      viewport={{ once, amount, margin: VIEWPORT_MARGIN }}
      variants={variants}
      {...props}
    >
      {children}
    </Tag>
  );
}

export { TAGS as MOTION_TAGS };
