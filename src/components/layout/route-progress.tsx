'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';

/*
 * A 2px gold bar at the very top of the viewport for navigations that take longer than
 * 200ms. No library: a click on an internal link (or startRouteProgress() before a
 * programmatic router.push) starts it, and the router committing the new URL
 * (history.pushState / replaceState) finishes it. Fast navigations never show it.
 */

const SHOW_AFTER_MS = 200;
/** Gives up if a navigation never commits (a link whose click was handled in place). */
const GIVE_UP_MS = 10_000;

const starters = new Set<() => void>();
const finishers = new Set<() => void>();
let historyPatched = false;

/*
 * The router updates the URL when the new page commits. Patched once and never restored:
 * the router wraps these too, and undoing ours on unmount could drop its wrapper. It may
 * call them during a commit-phase effect, so listeners run a microtask later.
 */
function patchHistory() {
  if (historyPatched) return;
  historyPatched = true;
  const notify = () => queueMicrotask(() => finishers.forEach((finish) => finish()));
  const { pushState, replaceState } = window.history;
  window.history.pushState = function (...args) {
    notify();
    return pushState.apply(this, args);
  };
  window.history.replaceState = function (...args) {
    notify();
    return replaceState.apply(this, args);
  };
}

/** Call just before router.push() for navigations that do not come from a link click. */
export function startRouteProgress() {
  starters.forEach((start) => start());
}

type Phase = 'idle' | 'loading' | 'done';

function isNavigationClick(event: MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false;
  }
  const anchor = (event.target as Element | null)?.closest?.('a[href]');
  if (!(anchor instanceof HTMLAnchorElement)) return false;
  if ((anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return false;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return false;
  // Same page (or an in-page #anchor): nothing loads.
  return url.pathname !== window.location.pathname || url.search !== window.location.search;
}

export function RouteProgress() {
  const [phase, setPhase] = React.useState<Phase>('idle');

  React.useEffect(() => {
    let showTimer: number | undefined;
    let giveUpTimer: number | undefined;
    let hideTimer: number | undefined;
    let pending = false;

    const clear = () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(giveUpTimer);
      window.clearTimeout(hideTimer);
    };

    const start = () => {
      clear();
      pending = true;
      showTimer = window.setTimeout(() => setPhase('loading'), SHOW_AFTER_MS);
      giveUpTimer = window.setTimeout(finish, GIVE_UP_MS);
    };

    function finish() {
      if (!pending) return;
      pending = false;
      clear();
      setPhase((current) => {
        if (current !== 'loading') return 'idle';
        hideTimer = window.setTimeout(() => setPhase('idle'), 400);
        return 'done';
      });
    }

    const onClick = (event: MouseEvent) => {
      if (isNavigationClick(event)) start();
    };

    patchHistory();
    // Capture phase: the router's own link handler prevents the default before bubbling.
    document.addEventListener('click', onClick, true);
    starters.add(start);
    finishers.add(finish);
    return () => {
      clear();
      document.removeEventListener('click', onClick, true);
      starters.delete(start);
      finishers.delete(finish);
    };
  }, []);

  if (phase === 'idle') return null;
  return (
    <div
      aria-hidden
      data-route-progress={phase}
      className="pointer-events-none fixed inset-x-0 top-0 z-(--z-toast) h-0.5"
    >
      <div
        className={cn(
          'h-full origin-left bg-gold',
          phase === 'loading'
            ? 'animate-route-progress motion-reduce:animate-none motion-reduce:opacity-60'
            : 'opacity-0 transition-opacity delay-150 duration-(--duration-fast) ease-luxe',
        )}
      />
    </div>
  );
}
