'use client';

import type { ExternalToast } from 'sonner';

/*
 * On-demand toasts. Sonner (and its <Toaster>) is not in the startup bundle: the first
 * notify() call asks <LazyToaster> to mount it, and queued toasts are shown once it is
 * listening. Use notify() instead of importing `toast` from 'sonner'.
 */

const listeners = new Set<() => void>();
let requested = false;
let markReady: () => void = () => {};
const ready = new Promise<void>((resolve) => {
  markReady = resolve;
});

/** For <LazyToaster>: subscribe to the mount request. */
export function subscribeToaster(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function isToasterRequested() {
  return requested;
}

/** Called by <LazyToaster> once the Toaster has mounted and subscribed. */
export function toasterReady() {
  markReady();
}

export function requestToaster() {
  if (requested) return;
  requested = true;
  listeners.forEach((listener) => listener());
}

/** Shows a toast, loading the toaster first if needed. */
export function notify(message: string, options?: ExternalToast) {
  requestToaster();
  void Promise.all([import('sonner'), ready]).then(([{ toast }]) => {
    toast(message, options);
  });
}
