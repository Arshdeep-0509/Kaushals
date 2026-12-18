'use client';

import * as React from 'react';
import { WifiOff } from 'lucide-react';

import { requestToaster } from '@/components/ui/notify';
import { useOnline } from '@/lib/online';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';

/**
 * Thin brown bar under the header while the browser has no connection. Render it inside a
 * positioned header: it hangs below it (absolute, top-full), so it moves with the header
 * and never pushes the page down.
 */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return <OfflineBannerView className="absolute inset-x-0 top-full" />;
}

/** The bar itself, unpositioned (also shown in the styleguide). */
export function OfflineBannerView({ className }: { className?: string }) {
  return (
    <div
      role="status"
      data-offline-banner=""
      className={cn(
        'pointer-events-auto flex min-h-8 items-center justify-center gap-2 bg-brown px-4 py-1.5 text-center text-13 text-ivory',
        className,
      )}
    >
      <WifiOff className="size-4 shrink-0 text-gold" strokeWidth={1.4} aria-hidden />
      You’re offline — some actions may not work
    </div>
  );
}

/**
 * Mounted once (Providers): a "Back online" toast when the connection returns. Also loads
 * the toaster on the visitor's first interaction (not during page load): an "offline"
 * toast cannot fetch its code offline, and a lazy chunk that fails to load would take the
 * page down with it.
 */
export function ConnectionWatcher() {
  React.useEffect(() => {
    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll'] as const;
    const load = () => {
      events.forEach((e) => window.removeEventListener(e, load));
      requestToaster();
    };
    events.forEach((e) => window.addEventListener(e, load, { once: true, passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, load));
  }, []);

  React.useEffect(() => {
    let wasOffline = !navigator.onLine;
    const onOffline = () => {
      wasOffline = true;
    };
    const onOnline = () => {
      if (wasOffline) toast.backOnline();
      wasOffline = false;
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);
  return null;
}
