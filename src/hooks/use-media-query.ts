'use client';

import { useCallback, useSyncExternalStore } from 'react';

import { breakpoints } from '@/lib/design-tokens';

/**
 * SSR-safe media query. Returns false on the server and during hydration, then the live
 * value. Prefer CSS (md:, lg:) for layout; use this only when behaviour must change.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** < 768px */
export function useIsMobile() {
  return useMediaQuery(`(max-width: ${breakpoints.md - 0.02}px)`);
}

/** 768–1023px */
export function useIsTablet() {
  return useMediaQuery(
    `(min-width: ${breakpoints.md}px) and (max-width: ${breakpoints.lg - 0.02}px)`,
  );
}

/** >= 1024px */
export function useIsDesktop() {
  return useMediaQuery(`(min-width: ${breakpoints.lg}px)`);
}
