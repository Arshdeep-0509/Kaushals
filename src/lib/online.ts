'use client';

import { useSyncExternalStore } from 'react';

import { toast } from '@/lib/toast';

/*
 * The browser's connection state. navigator.onLine is only a hint (true can still mean a
 * captive portal), but false is reliable: no network at all.
 */

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** True on the server and during hydration, then the live state. */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && !navigator.onLine;
}

export { subscribe as subscribeOnline };

/**
 * For cart and wishlist actions: while offline, shows a toast and returns true, and the
 * caller leaves state unchanged.
 */
export function blockedOffline(what: 'bag' | 'wishlist'): boolean {
  if (!isOffline()) return false;
  toast.offline(what);
  return true;
}
