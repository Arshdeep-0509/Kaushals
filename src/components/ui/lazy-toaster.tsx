'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

import { isToasterRequested, subscribeToaster, toasterReady } from './notify';

/** Fires after the Toaster's own effects (it is the next sibling), i.e. once it listens. */
function ReadySignal() {
  React.useEffect(() => {
    toasterReady();
  }, []);
  return null;
}

// Toaster and its ready signal load and mount together, so queued toasts are never lost.
const ToasterWithSignal = dynamic(
  () =>
    import('./sonner').then(({ Toaster }) => {
      function LoadedToaster() {
        return (
          <>
            <Toaster />
            <ReadySignal />
          </>
        );
      }
      return LoadedToaster;
    }),
  { ssr: false },
);

/** Mounts Sonner's <Toaster> the first time notify() is called. */
export function LazyToaster() {
  const requested = React.useSyncExternalStore(subscribeToaster, isToasterRequested, () => false);
  return requested ? <ToasterWithSignal /> : null;
}
