'use client';

import * as React from 'react';
import { LazyMotion } from 'motion/react';

import { CartProvider } from '@/components/cart/cart-provider';
import { UIProvider } from '@/components/layout/ui-provider';
import { LazyToaster } from '@/components/ui/lazy-toaster';
import { SessionProvider } from '@/lib/auth/session-provider';
import { WishlistProvider } from '@/lib/wishlist/wishlist-provider';

/**
 * App-wide client providers. Mounted once in the root layout.
 * LazyMotion: motion components use the small `m` build, and the animation features load
 * asynchronously (not in the startup bundle). `strict` throws if a full `motion.*` sneaks in.
 */
const loadMotionFeatures = () => import('@/components/motion/features').then((mod) => mod.default);

export function Providers({
  children,
  checkoutPreview,
}: {
  children: React.ReactNode;
  /** USE_MOCK_DATA: Checkout opens the /checkout preview instead of Shopify's checkout. */
  checkoutPreview: boolean;
}) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <UIProvider>
        <SessionProvider>
          <CartProvider checkoutPreview={checkoutPreview}>
            <WishlistProvider>
              {children}
              <LazyToaster />
            </WishlistProvider>
          </CartProvider>
        </SessionProvider>
      </UIProvider>
    </LazyMotion>
  );
}
