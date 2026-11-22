'use client';

import * as React from 'react';

import { CartProvider } from '@/components/cart/cart-store';
import { UIProvider } from '@/components/layout/ui-provider';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';

/** App-wide client providers. Mounted once in the root layout. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <UIProvider>
      <CartProvider>
        <TooltipProvider>
          {children}
          <Toaster />
        </TooltipProvider>
      </CartProvider>
    </UIProvider>
  );
}
