'use client';

import * as React from 'react';

import { useBottomUi } from '@/lib/bottom-ui';

/**
 * A fixed bottom bar that server components can render: registers its height as
 * --bottom-ui-height so toasts and the consent bar sit above it.
 */
export function BottomBar({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useBottomUi();
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
