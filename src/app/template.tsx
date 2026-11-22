'use client';

import * as React from 'react';
import * as m from 'motion/react-m';

import { useReducedMotionSafe } from '@/components/motion/use-reduced-motion-safe';

/*
 * Re-mounts on every navigation, so each new page fades in (opacity 0 → 1, y 8 → 0, 0.4s).
 * No exit animation: the App Router does not support it reliably.
 *
 * The very first page load is not animated, so the server-rendered HTML is visible
 * immediately (no blank page before hydration, no LCP penalty).
 */
const session = { hasNavigated: false };

export default function Template({ children }: { children: React.ReactNode }) {
  const { page } = useReducedMotionSafe();
  const [animateIn] = React.useState(() => session.hasNavigated);

  React.useEffect(() => {
    session.hasNavigated = true;
  }, []);

  return (
    <m.div
      initial={animateIn ? page.initial : false}
      animate={page.animate}
      transition={page.transition}
    >
      {children}
    </m.div>
  );
}
