'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';

import { useIsMobile } from '@/hooks/use-media-query';
import { TRANSPARENT_HEADER_ROUTES } from '@/lib/constants';

import { CartDrawer } from './cart-drawer';
import { Header, type HeaderVariant } from './header';
import { MobileMenu } from './mobile-menu';
import { MobileTabBar } from './mobile-tab-bar';
import { SearchOverlay } from './search-overlay';
import { TabletMenu } from './tablet-menu';
import { useUI } from './ui-provider';

/*
 * Components that read the pathname. With Cache Components, usePathname() suspends while
 * a dynamic route's params are unknown, so SiteShell renders each of these inside its
 * own <Suspense> with a pathname-free fallback.
 */

export function RoutedHeader({ variant }: { variant?: HeaderVariant }) {
  const pathname = usePathname();
  const resolved =
    variant ?? (TRANSPARENT_HEADER_ROUTES.includes(pathname) ? 'transparent' : 'solid');
  return <Header variant={resolved} pathname={pathname} />;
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

/** Menus, search and bag. One `menu` state picks the tablet drawer or full-screen sheet. */
export function Overlays() {
  const ui = useUI();
  const isMobile = useIsMobile();
  const menuOpen = ui.isOpen('menu');

  return (
    <>
      <TabletMenu open={menuOpen && !isMobile} />
      <MobileMenu open={menuOpen && isMobile} />
      <SearchOverlay />
      <CartDrawer />
    </>
  );
}
