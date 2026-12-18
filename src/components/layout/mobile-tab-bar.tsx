'use client';

import Link from 'next/link';
import { Home, LayoutGrid, Search, ShoppingBag, User, type LucideIcon } from 'lucide-react';

import { CartBadge } from '@/components/cart/cart-badge';
import { useCartCount } from '@/components/cart/cart-provider';
import { useSession } from '@/lib/auth/session-provider';
import {
  ROUTES,
  TAB_BAR,
  TAB_BAR_HIDDEN_ROUTES,
  TAB_BAR_RESTORABLE_ROUTES,
  type TabBarIcon,
} from '@/lib/constants';
import { cn } from '@/lib/utils';

import { useUI } from './ui-provider';
import { useBottomUi } from '@/lib/bottom-ui';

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

const matches = (routes: string[], pathname: string) =>
  routes.some(
    (route) => pathname === route || pathname.startsWith(route.endsWith('/') ? route : `${route}/`),
  );

export const isTabBarHidden = (pathname: string) => matches(TAB_BAR_HIDDEN_ROUTES, pathname);

/**
 * < md: fixed bottom navigation. Hidden on routes with their own sticky action bar; an empty
 * bag and /search without results bring it back (they render a [data-show-tab-bar] marker).
 */
export function MobileTabBar({ pathname }: { pathname: string }) {
  const ui = useUI();
  const count = useCartCount();
  const { session } = useSession();
  const hidden = isTabBarHidden(pathname);
  const bottomUi = useBottomUi();

  if (hidden && !matches(TAB_BAR_RESTORABLE_ROUTES, pathname)) return null;

  return (
    <nav
      ref={bottomUi}
      aria-label="Main"
      className={cn(
        'fixed inset-x-0 bottom-0 z-(--z-tabbar) grid grid-cols-5 border-t border-gold-soft bg-white px-1 pb-[env(safe-area-inset-bottom)] shadow-bar md:hidden',
        hidden && 'hidden max-md:[:root:has([data-show-tab-bar])_&]:grid',
      )}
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
            href={item.href === ROUTES.account && !session ? ROUTES.login : item.href}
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
              // A page reached from Account (e.g. /wishlist?from=account) keeps Account current.
              item.href === ROUTES.account &&
                '[:root:has([data-tab-active=account])_&]:border-gold [:root:has([data-tab-active=account])_&]:font-medium [:root:has([data-tab-active=account])_&]:text-brown',
            )}
          >
            <Icon className="size-[22px]" strokeWidth={1.4} aria-hidden />
            {item.label}
            {isBag ? <CartBadge className="top-2 left-[calc(50%+4px)]" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
