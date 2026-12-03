import * as React from 'react';

import { SiteShell } from './site-shell';

/**
 * The storefront's page frame: SiteShell plus, below md, bottom padding so the fixed tab bar
 * (64px + 1px border + safe area) never covers content. Used by the (site) layout and the
 * root not-found page. Checkout has its own minimal frame.
 */
export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col pb-[calc(4rem+1px+env(safe-area-inset-bottom))] md:pb-0">
      <SiteShell>{children}</SiteShell>
    </div>
  );
}
