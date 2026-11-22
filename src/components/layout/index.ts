/*
 * Site chrome (reference list). Import components from their own files, not this barrel:
 * a barrel import makes every 'use client' module it re-exports part of the page bundle.
 * The overlays (menus, search, cart drawer) are code-split in routed.tsx and must never be
 * re-exported here.
 */
export { AnnouncementBar } from './announcement-bar';
export { Footer } from './footer';
export { Header } from './header';
export { MegaMenuPanel, useMegaMenu } from './mega-menu';
export { MobileFooter } from './mobile-footer';
export { MobileTabBar } from './mobile-tab-bar';
export { SiteShell } from './site-shell';
export { TransparentHeader } from './transparent-header';
export { UIProvider, useUI, type Overlay } from './ui-provider';
