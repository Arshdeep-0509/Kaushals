'use client';

import { useCallback, useEffect, useRef } from 'react';

const MARKER = '__sheet';

type HistoryState = Record<string, unknown> | null;

/**
 * Lets the browser / Android back button close a sheet. While `open`, an extra history
 * entry (same URL, Next's router state copied, plus a marker) sits on top of the page's
 * entry; going back pops it and calls `onBack`.
 *
 * When the sheet closes from the UI, call the returned `release`:
 * - `release('back')` drops the extra entry (close / Esc / nothing to apply);
 * - `release('reuse')` leaves it for the caller's next `router.replace(…)` to overwrite,
 *   so applying filters adds exactly one history entry and back returns to the
 *   unfiltered page.
 */
export function useSheetHistory(open: boolean, onBack: () => void) {
  const pushed = useRef(false);
  const onBackRef = useRef(onBack);

  useEffect(() => {
    onBackRef.current = onBack;
  });

  useEffect(() => {
    if (!open) return;
    const current = window.history.state as HistoryState;
    // The marker also keeps React's dev double-run of this effect from pushing twice.
    if (!current?.[MARKER]) {
      window.history.pushState({ ...current, [MARKER]: true }, '');
    }
    pushed.current = true;

    const onPopState = (event: PopStateEvent) => {
      if ((event.state as HistoryState)?.[MARKER]) return;
      pushed.current = false;
      onBackRef.current();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [open]);

  return useCallback((mode: 'back' | 'reuse') => {
    if (!pushed.current) return;
    pushed.current = false;
    if (mode === 'back' && (window.history.state as HistoryState)?.[MARKER]) {
      window.history.back();
    }
  }, []);
}
