'use client';

import type { ExternalToast, toast as sonnerToast } from 'sonner';

/*
 * On-demand toasts. Sonner (and its <Toaster>) is not in the startup bundle: the first
 * notify() call asks <LazyToaster> to mount it, and queued toasts are shown once it is
 * listening (ConnectionWatcher also mounts it once the page is idle, so toasts work
 * offline). Use notify() instead of importing `toast` from 'sonner'.
 */

const listeners = new Set<() => void>();
let requested = false;
type Toast = typeof sonnerToast;
let markReady: (toast: Toast) => void = () => {};
// Resolves with Sonner's toast() from the Toaster's own chunk: no second import, which
// matters offline (a chunk that is not loaded yet cannot be fetched).
const ready = new Promise<Toast>((resolve) => {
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
export function toasterReady(toast: Toast) {
  markReady(toast);
}

export function requestToaster() {
  if (requested) return;
  requested = true;
  listeners.forEach((listener) => listener());
}

export type ToastKind = 'message' | 'success' | 'error' | 'info';

/**
 * Shows a toast, loading the toaster first if needed. Prefer the typed presets in
 * @/lib/toast; this is the low-level call they share.
 */
export function notify(message: string, options?: ExternalToast, kind: ToastKind = 'message') {
  requestToaster();
  void ready.then((toast) => {
    if (kind === 'message') toast(message, options);
    else toast[kind](message, options);
  });
}
