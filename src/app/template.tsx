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
const session = { hasNavigated: false, backOrForward: false };

/*
 * Back / forward (product -> listing): no fade. The router restores the scroll position, and
 * an 8px slide-in from there would read as the page jumping.
 */
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    session.backOrForward = true;
  });
}

export default function Template({ children }: { children: React.ReactNode }) {
  const { page } = useReducedMotionSafe();
  const [animateIn] = React.useState(() => session.hasNavigated && !session.backOrForward);

  React.useEffect(() => {
    session.hasNavigated = true;
    session.backOrForward = false;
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
