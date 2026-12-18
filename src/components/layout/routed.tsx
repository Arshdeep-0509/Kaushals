'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

import { useIsMobile } from '@/hooks/use-media-query';

import { Header } from './header';
import { MobileTabBar } from './mobile-tab-bar';
import { useUI } from './ui-provider';

/*
 * Overlays are code-split: none of their code (Radix dialog/accordion, search UI, cart UI)
 * is in the initial bundle. Each loads when first opened, or on the visitor's first
 * interaction so it is usually ready before they need it.
 */
const loadTabletMenu = () => import('./tablet-menu').then((m) => m.TabletMenu);
const loadMobileMenu = () => import('./mobile-menu').then((m) => m.MobileMenu);
const loadSearchOverlay = () => import('./search-overlay').then((m) => m.SearchOverlay);
const loadCartDrawer = () => import('./cart-drawer').then((m) => m.CartDrawer);

const TabletMenu = dynamic(loadTabletMenu, { ssr: false });
const MobileMenu = dynamic(loadMobileMenu, { ssr: false });
const SearchOverlay = dynamic(loadSearchOverlay, { ssr: false });
const CartDrawer = dynamic(loadCartDrawer, { ssr: false });

/** Warms the overlay chunks after the first user interaction (never during page load). */
function usePrefetchOverlaysOnIntent() {
  React.useEffect(() => {
    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll'] as const;
    const prefetch = () => {
      events.forEach((e) => window.removeEventListener(e, prefetch));
      const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      // Best effort: offline, a chunk fails now and loads when the overlay first opens.
      const warm = (load: () => Promise<unknown>) => void load().catch(() => {});
      idle(() => {
        warm(loadTabletMenu);
        warm(loadMobileMenu);
        warm(loadSearchOverlay);
        warm(loadCartDrawer);
        warm(() => import('@/components/ui/sonner'));
      });
    };
    events.forEach((e) => window.addEventListener(e, prefetch, { once: true, passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, prefetch));
  }, []);
}

/*
 * Components that read the pathname. With Cache Components, usePathname() suspends while
 * a dynamic route's params are unknown, so SiteShell renders each of these inside its
 * own <Suspense> with a pathname-free fallback.
 */

/** Header with the pathname for active nav states. */
export function RoutedHeader() {
  const pathname = usePathname();
  return <Header pathname={pathname} />;
}

export function RoutedTabBar() {
  const pathname = usePathname();
  return <MobileTabBar pathname={pathname} />;
}

/** Closes every overlay after client navigation. */
export function RouteChangeCloser() {
  const pathname = usePathname();
  const { closeOverlay } = useUI();
  const previous = React.useRef(pathname);

  React.useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    closeOverlay();
  }, [pathname, closeOverlay]);

  return null;
}

/**
 * Menus, search and bag. One `menu` state picks the tablet drawer or full-screen sheet.
 * Each overlay mounts after its first open and stays mounted (close animation, focus return).
 */
export function Overlays() {
  const ui = useUI();
  const isMobile = useIsMobile();
  const menuOpen = ui.isOpen('menu');
  usePrefetchOverlaysOnIntent();

  return (
    <>
      {ui.opened.has('menu') ? (
        <>
          <TabletMenu open={menuOpen && !isMobile} />
          <MobileMenu open={menuOpen && isMobile} />
        </>
      ) : null}
      {ui.opened.has('search') ? <SearchOverlay /> : null}
      {ui.opened.has('cart') ? <CartDrawer /> : null}
    </>
  );
}
