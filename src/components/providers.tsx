'use client';

import * as React from 'react';
import { LazyMotion } from 'motion/react';

import { CartProvider } from '@/components/cart/cart-provider';
import { UIProvider } from '@/components/layout/ui-provider';
import { LazyToaster } from '@/components/ui/lazy-toaster';

/**
 * App-wide client providers. Mounted once in the root layout.
 * LazyMotion: motion components use the small `m` build, and the animation features load
 * asynchronously (not in the startup bundle). `strict` throws if a full `motion.*` sneaks in.
 */
const loadMotionFeatures = () => import('@/components/motion/features').then((mod) => mod.default);

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <UIProvider>
        <CartProvider>
          {children}
          <LazyToaster />
        </CartProvider>
      </UIProvider>
    </LazyMotion>
  );
}
