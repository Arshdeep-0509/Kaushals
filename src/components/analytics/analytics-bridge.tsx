'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';

import { useConsent } from '@/components/layout/consent';
import { notifyConsentChanged, track } from '@/lib/analytics';

/**
 * Tells the analytics layer when consent changes, and sends page_view on
 * every route change (and once when consent is given on the current page). Render inside
 * <Suspense>: it reads the pathname.
 */
export function AnalyticsBridge() {
  const { consent } = useConsent();
  const enabled = consent?.analytics === true;
  const pathname = usePathname();

  React.useEffect(() => {
    notifyConsentChanged();
    if (!enabled) return;
    // After the new page's title is set.
    const timer = window.setTimeout(() => {
      track('page_view', {
        page_path: `${window.location.pathname}${window.location.search}`,
        page_title: document.title,
        page_location: window.location.href,
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [enabled, pathname]);

  return null;
}
