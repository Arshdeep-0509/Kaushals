'use client';

import { useEffect, useRef, useState } from 'react';

export type ScrollDirection = 'up' | 'down';

type ScrollState = { direction: ScrollDirection; y: number };

/**
 * Tracks vertical scroll direction, throttled to one update per animation frame.
 * Movements smaller than `threshold` px are ignored to avoid jitter (e.g. iOS bounce).
 */
export function useScrollDirection(threshold = 8): ScrollState {
  const [state, setState] = useState<ScrollState>({ direction: 'up', y: 0 });
  const lastY = useRef(0);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    lastY.current = window.scrollY;

    // The page may already be scrolled when this mounts (restored position, back/forward,
    // or a scroll before hydration finished). Sync y once on the next frame; direction
    // stays 'up' so the header is shown.
    const initial = window.requestAnimationFrame(() => {
      const y = Math.max(0, window.scrollY);
      lastY.current = y;
      setState((prev) => (prev.y === y ? prev : { direction: 'up', y }));
    });

    const update = () => {
      frame.current = null;
      const y = Math.max(0, window.scrollY);
      const delta = y - lastY.current;
      if (Math.abs(delta) < threshold) return;
      const direction: ScrollDirection = delta > 0 ? 'down' : 'up';
      lastY.current = y;
      setState((prev) => (prev.direction === direction && prev.y === y ? prev : { direction, y }));
    };

    const onScroll = () => {
      if (frame.current === null) frame.current = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(initial);
      window.removeEventListener('scroll', onScroll);
      if (frame.current !== null) window.cancelAnimationFrame(frame.current);
    };
  }, [threshold]);

  return state;
}
