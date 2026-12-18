'use client';

import * as React from 'react';
import { LazyMotion } from 'motion/react';

import { CartProvider } from '@/components/cart/cart-provider';
import { UIProvider } from '@/components/layout/ui-provider';
import { LazyToaster } from '@/components/ui/lazy-toaster';
import { SessionProvider } from '@/lib/auth/session-provider';
import { WishlistProvider } from '@/lib/wishlist/wishlist-provider';
import { ConnectionWatcher } from '@/components/layout/offline-banner';
import { RouteProgress } from '@/components/layout/route-progress';
import { ConsentProvider } from '@/components/layout/consent';
import { AnalyticsBridge } from '@/components/analytics/analytics-bridge';
import { VendorScripts } from '@/components/analytics/vendor-scripts';
import dynamic from 'next/dynamic';

/**
 * App-wide client providers. Mounted once in the root layout.
 * LazyMotion: motion components use the small `m` build, and the animation features load
 * asynchronously (not in the startup bundle). `strict` throws if a full `motion.*` sneaks in.
 */
const loadMotionFeatures = () => import('@/components/motion/features').then((mod) => mod.default);

// Development and preview stores only (?debug=analytics).
const AnalyticsDebug = dynamic(
  () => import('@/components/analytics/analytics-debug').then((m) => m.AnalyticsDebug),
  { ssr: false },
);

export function Providers({
  children,
  checkoutPreview,
  analyticsDebug,
}: {
  children: React.ReactNode;
  /** USE_MOCK_DATA: Checkout opens the /checkout preview instead of Shopify's checkout. */
  checkoutPreview: boolean;
  /** Allow the ?debug=analytics overlay (development, or a store on mock data). */
  analyticsDebug: boolean;
}) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <UIProvider>
        <SessionProvider>
          <CartProvider checkoutPreview={checkoutPreview}>
            <WishlistProvider>
              <ConsentProvider>
                {children}
                <React.Suspense fallback={null}>
                  <AnalyticsBridge />
                </React.Suspense>
                <VendorScripts />
                {analyticsDebug ? <AnalyticsDebug /> : null}
              </ConsentProvider>
              <RouteProgress />
              <ConnectionWatcher />
              <LazyToaster />
            </WishlistProvider>
          </CartProvider>
        </SessionProvider>
      </UIProvider>
    </LazyMotion>
  );
}
