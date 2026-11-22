'use client';

import * as React from 'react';

import { cappedStagger } from './presets';
import { MOTION_TAGS, VIEWPORT_MARGIN, type MotionTag, type RevealVariant } from './reveal';
import { useReducedMotionSafe } from './use-reduced-motion-safe';

type StaggerProps = {
  as?: MotionTag;
  /** Seconds between items. Capped so the last item starts within 0.6s. */
  interval?: number;
  delay?: number;
  /** inView: when scrolled into view (grids, footer). mount: immediately (menus, panels). */
  trigger?: 'inView' | 'mount';
  /** Number of items, when children are not the items themselves (e.g. a mapped grid). */
  count?: number;
  once?: boolean;
  amount?: number;
  className?: string;
  children?: React.ReactNode;
  'aria-label'?: string;
};

/**
 * Animates descendant <StaggerItem>s in sequence. Items can be nested anywhere below it;
 * they inherit the `hidden` → `show` states from this parent.
 */
export function Stagger({
  as = 'div',
  interval = 0.08,
  delay = 0,
  trigger = 'inView',
  count,
  once = true,
  amount = 0.15,
  children,
  ...props
}: StaggerProps) {
  const presets = useReducedMotionSafe();
  const Tag = MOTION_TAGS[as];
  const items = count ?? React.Children.count(children);
  const variants = React.useMemo(
    () => presets.staggerContainer(cappedStagger(interval, items), delay),
    [presets, interval, items, delay],
  );

  const triggerProps =
    trigger === 'mount'
      ? { animate: 'show' }
      : { whileInView: 'show', viewport: { once, amount, margin: VIEWPORT_MARGIN } };

  return (
    <Tag initial="hidden" variants={variants} {...triggerProps} {...props}>
      {children}
    </Tag>
  );
}

type StaggerItemProps = {
  as?: MotionTag;
  variant?: RevealVariant;
  className?: string;
  children?: React.ReactNode;
};

/** One item in a <Stagger>. Takes its timing from the parent. */
export function StaggerItem({
  as = 'div',
  variant = 'fadeUp',
  children,
  ...props
}: StaggerItemProps) {
  const presets = useReducedMotionSafe();
  const Tag = MOTION_TAGS[as];
  return (
    <Tag variants={presets[variant]} {...props}>
      {children}
    </Tag>
  );
}
