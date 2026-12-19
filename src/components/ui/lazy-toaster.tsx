'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

import { isToasterRequested, subscribeToaster, toasterReady } from './notify';

/** Fires after the Toaster's own effects (it is the next sibling), i.e. once it listens. */
function ReadySignal({ toast }: { toast: Parameters<typeof toasterReady>[0] }) {
  React.useEffect(() => {
    toasterReady(toast);
  }, [toast]);
  return null;
}

// Toaster and its ready signal load and mount together, so queued toasts are never lost.
const ToasterWithSignal = dynamic(
  () =>
    import('./sonner')
      .then(({ Toaster, toast }) => {
        function LoadedToaster() {
          return (
            <>
              <Toaster />
              <ReadySignal toast={toast} />
            </>
          );
        }
        return LoadedToaster;
      })
      .catch(() => {
        // Offline (or a failed deploy chunk): no toasts this visit, but the page keeps
        // working. The inline messages (forms, offline banner) still explain what happened.
        function NoToaster() {
          return null;
        }
        return NoToaster;
      }),
  { ssr: false },
);

/** Mounts Sonner's <Toaster> the first time notify() is called. */
export function LazyToaster() {
  const requested = React.useSyncExternalStore(subscribeToaster, isToasterRequested, () => false);
  return requested ? <ToasterWithSignal /> : null;
}
