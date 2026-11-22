import * as React from 'react';

import { AnnouncementBar } from './announcement-bar';
import { Footer } from './footer';
import { Header, type HeaderVariant } from './header';
import { MobileFooter } from './mobile-footer';
import { Overlays, RouteChangeCloser, RoutedHeader, RoutedTabBar } from './routed';

type SiteShellProps = {
  children: React.ReactNode;
  /** Force a header variant. Default: from TRANSPARENT_HEADER_ROUTES in constants. */
  headerVariant?: HeaderVariant;
};

/**
 * Site chrome around every page: skip link, announcement bar, header, <main id="main">,
 * footers, mobile tab bar and the overlays (menus, search, bag).
 */
export function SiteShell({ children, headerVariant }: SiteShellProps) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-(--z-toast) bg-brown px-4 py-3 text-label text-ivory focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <AnnouncementBar />
      <React.Suspense fallback={<Header variant={headerVariant ?? 'solid'} />}>
        <RoutedHeader variant={headerVariant} />
      </React.Suspense>

      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>

      <Footer />
      <MobileFooter />

      <React.Suspense fallback={null}>
        <RoutedTabBar />
        <RouteChangeCloser />
      </React.Suspense>
      <Overlays />
    </>
  );
}
