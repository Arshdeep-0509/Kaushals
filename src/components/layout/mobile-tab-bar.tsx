'use client';

import Link from 'next/link';
import { Home, LayoutGrid, Search, ShoppingBag, User, type LucideIcon } from 'lucide-react';

import { useCartCount } from '@/components/cart/cart-store';
import { ROUTES, TAB_BAR, TAB_BAR_HIDDEN_ROUTES, type TabBarIcon } from '@/lib/constants';
import { cn } from '@/lib/utils';

import { useUI } from './ui-provider';

const ICONS: Record<TabBarIcon, LucideIcon> = {
  Home,
  LayoutGrid,
  Search,
  User,
  ShoppingBag,
};

function isActive(href: string, pathname: string) {
  if (href === ROUTES.home) return pathname === ROUTES.home;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isTabBarHidden(pathname: string) {
  return TAB_BAR_HIDDEN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(route.endsWith('/') ? route : `${route}/`),
  );
}

/** < md: fixed bottom navigation. Hidden on routes with their own sticky action bar. */
export function MobileTabBar({ pathname }: { pathname: string }) {
  const ui = useUI();
  const count = useCartCount();

  if (isTabBarHidden(pathname)) return null;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-(--z-tabbar) grid grid-cols-5 border-t border-gold-soft bg-white px-1 pb-[env(safe-area-inset-bottom)] shadow-bar md:hidden"
    >
      {TAB_BAR.map((item) => {
        const Icon = ICONS[item.icon];
        // Overlay items are "active" while their overlay is open.
        const overlayActive =
          (item.action === 'menu' && ui.isOpen('menu')) ||
          (item.action === 'search' && ui.isOpen('search'));
        const routeActive = !ui.modalOpen && isActive(item.href, pathname);
        const active = overlayActive || routeActive;
        const isBag = item.icon === 'ShoppingBag';
        const opensOverlay = item.action === 'menu' || item.action === 'search';

        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={routeActive ? 'page' : undefined}
            aria-label={isBag ? `Bag, ${count} ${count === 1 ? 'item' : 'items'}` : undefined}
            aria-haspopup={opensOverlay ? 'dialog' : undefined}
            onClick={(event) => {
              if (item.action === 'menu' || item.action === 'search') {
                event.preventDefault();
                ui.openOverlay(item.action);
              }
              // Bag on mobile navigates to /cart (no drawer).
            }}
            className={cn(
              'relative flex h-16 flex-col items-center justify-center gap-1 border-t-2 text-[10.5px] tracking-[0.08em]',
              active
                ? 'border-gold font-medium text-brown'
                : 'border-transparent text-brown-soft hover:text-brown',
            )}
          >
            <Icon className="size-[22px]" strokeWidth={1.4} aria-hidden />
            {item.label}
            {isBag && count > 0 ? (
              <span
                aria-hidden
                className="absolute top-2 left-[calc(50%+4px)] grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] leading-none font-medium tracking-normal text-ink"
              >
                {count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
