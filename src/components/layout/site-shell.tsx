import * as React from 'react';

import { AnnouncementBar } from './announcement-bar';
import { Footer } from './footer';
import { Header } from './header';
import { MobileFooter } from './mobile-footer';
import { Overlays, RouteChangeCloser, RoutedHeader, RoutedTabBar } from './routed';

type SiteShellProps = {
  children: React.ReactNode;
};

/**
 * Site chrome around every page: skip link, announcement bar, header, <main id="main">,
 * footers, mobile tab bar and the overlays (menus, search, bag).
 */
export function SiteShell({ children }: SiteShellProps) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-(--z-toast) bg-brown px-4 py-3 text-label text-ivory focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:inline-flex focus:min-h-11 focus:items-center"
      >
        Skip to content
      </a>
      <AnnouncementBar />
      {/* Same markup with or without the pathname, so the streamed swap cannot shift layout. */}
      <React.Suspense fallback={<Header />}>
        <RoutedHeader />
      </React.Suspense>

      {/*
        At least a screen tall: while a page streams in, its skeleton is often shorter than
        the content, and a footer that starts on screen would jump down (layout shift).
      */}
      <main id="main" tabIndex={-1} className="min-h-svh flex-1 outline-none">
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
