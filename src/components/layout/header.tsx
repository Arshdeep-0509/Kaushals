'use client';

import * as React from 'react';
import Link from 'next/link';
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User } from 'lucide-react';

import { CartBadge } from '@/components/cart/cart-badge';
import { useCartCount } from '@/components/cart/cart-provider';
import { Wordmark } from '@/components/common/wordmark';
import { WishlistBadge } from '@/components/wishlist/wishlist-badge';
import { useIsMobile } from '@/hooks/use-media-query';
import { useScrollDirection } from '@/hooks/use-scroll-direction';
import { useSession } from '@/lib/auth/session-provider';
import { MAIN_NAV, ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

import { MEGA_MENU_ID, MegaMenuPanel, useMegaMenu } from './mega-menu';
import { useUI } from './ui-provider';
import { OfflineBanner } from './offline-banner';

type HeaderProps = {
  /** Current route, for active states. Null while unknown (prerendered shell). */
  pathname?: string | null;
};

const SOLID_AFTER = 80;
const HIDE_AFTER = 200;

const iconButton =
  'relative grid size-11 shrink-0 cursor-pointer place-items-center [&>svg]:opacity-70 [&>svg]:transition-opacity [&>svg]:duration-(--duration-fast) hover:[&>svg]:opacity-100 focus-visible:[&>svg]:opacity-100';

/*
 * Transparent mode is pure CSS so it is right in the first server-rendered paint: a page
 * opts in by rendering <TransparentHeader /> (a hidden marker), and the selectors below
 * match ":root:has([data-header-transparent])". JS only adds data-solid once the visitor
 * scrolls past 80px or opens an overlay. No pathname is needed, so the prerendered
 * fallback and the live header are identical and nothing shifts.
 */
export function Header({ pathname = null }: HeaderProps) {
  const ui = useUI();
  const count = useCartCount();
  const isMobile = useIsMobile();
  const { direction, y } = useScrollDirection();
  const mega = useMegaMenu();

  const overlayOpen = ui.open !== null;
  const solid = y > SOLID_AFTER || overlayOpen;
  const hidden = direction === 'down' && y > HIDE_AFTER && !overlayOpen;
  const bagLabel = `Bag, ${count} ${count === 1 ? 'piece' : 'pieces'}`;
  const { session } = useSession();
  const wishlistCount = useWishlist().count;
  const wishlistLabel = wishlistCount
    ? `Wishlist, ${wishlistCount} ${wishlistCount === 1 ? 'piece' : 'pieces'}`
    : 'Wishlist';

  return (
    <div
      // Transparent pages: the header overlays the hero and takes no space.
      // pointer-events-none: when the header slides away, the sticky box it leaves behind
      // must not swallow taps on content scrolled under it. The header itself opts back in.
      className="pointer-events-none sticky top-0 z-(--z-header) [:root:has([data-header-transparent])_&]:h-0 [:root:has([data-own-mobile-header])_&]:max-md:hidden"
      onBlur={(event) => {
        if (mega.open && !event.currentTarget.contains(event.relatedTarget as Node | null)) {
          mega.close();
        }
      }}
    >
      <header
        data-solid={solid ? '' : undefined}
        data-hidden={hidden ? '' : undefined}
        className={cn(
          'pointer-events-auto relative border-b border-gold-soft bg-ivory/96 text-brown backdrop-blur-md',
          'transition-[translate,background-color,color,border-color] duration-(--duration-base) ease-luxe',
          '[:root:has([data-header-transparent])_&:not([data-solid])]:border-ivory/35',
          '[:root:has([data-header-transparent])_&:not([data-solid])]:bg-transparent',
          '[:root:has([data-header-transparent])_&:not([data-solid])]:text-ivory',
          '[:root:has([data-header-transparent])_&:not([data-solid])]:backdrop-blur-none',
          hidden && '-translate-y-full',
        )}
      >
        <div className="container-site grid h-15 grid-cols-[1fr_auto_1fr] items-center gap-4 max-md:px-2! md:h-21">
          {/* Left: desktop nav or hamburger */}
          <div className="flex items-center">
            <button
              type="button"
              aria-label="Open menu"
              aria-haspopup="dialog"
              onClick={() => ui.openOverlay('menu')}
              className={cn(iconButton, 'lg:hidden')}
            >
              <Menu className="size-[22px]" strokeWidth={1.4} aria-hidden />
            </button>

            <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
              {MAIN_NAV.map((item) =>
                item.megaMenu ? (
                  <button
                    key={item.label}
                    ref={mega.triggerRef}
                    type="button"
                    aria-expanded={mega.open}
                    aria-controls={MEGA_MENU_ID}
                    onClick={mega.toggle}
                    onMouseEnter={mega.scheduleOpen}
                    onMouseLeave={mega.scheduleClose}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-label"
                  >
                    {item.label}
                    <ChevronDown
                      className={cn(
                        'size-3.5 transition-transform duration-(--duration-fast)',
                        mega.open && 'rotate-180',
                      )}
                      strokeWidth={1.4}
                      aria-hidden
                    />
                  </button>
                ) : (
                  <Link
                    key={item.label}
                    href={item.href}
                    aria-current={pathname === item.href ? 'page' : undefined}
                    className="inline-flex min-h-11 items-center link-underline text-label text-current"
                  >
                    {item.label}
                  </Link>
                ),
              )}
            </nav>
          </div>

          {/* Centre */}
          <Wordmark tone="current" />

          {/* Right */}
          <div className="flex items-center justify-end gap-0.5 md:gap-1">
            <Link
              href={ROUTES.search}
              aria-label="Search"
              aria-haspopup="dialog"
              className={cn(iconButton, 'text-current')}
              onClick={(event) => {
                event.preventDefault();
                ui.openOverlay('search');
              }}
            >
              <Search className="size-[22px]" strokeWidth={1.4} aria-hidden />
            </Link>
            <Link
              href={session ? ROUTES.account : ROUTES.login}
              aria-label="Account"
              className={cn(iconButton, 'hidden text-current lg:grid')}
            >
              <User className="size-[22px]" strokeWidth={1.4} aria-hidden />
            </Link>
            <Link
              href={ROUTES.wishlist}
              aria-label={wishlistLabel}
              className={cn(iconButton, 'hidden text-current lg:grid')}
            >
              <Heart className="size-[22px]" strokeWidth={1.4} aria-hidden />
              <WishlistBadge className="top-1.5 right-1" />
            </Link>
            <Link
              href={ROUTES.cart}
              aria-label={bagLabel}
              className={cn(iconButton, 'text-current')}
              onClick={(event) => {
                // md+ opens the drawer; mobile goes to the full bag page.
                if (isMobile) return;
                event.preventDefault();
                ui.openOverlay('cart');
              }}
            >
              <ShoppingBag className="size-[22px]" strokeWidth={1.4} aria-hidden />
              <CartBadge className="top-1.5 right-1" />
            </Link>
          </div>
        </div>

        <div className="hidden lg:block">
          <MegaMenuPanel
            open={mega.open}
            panelRef={mega.panelRef}
            pathname={pathname}
            onMouseEnter={mega.cancelClose}
            onMouseLeave={mega.scheduleClose}
            onClose={() => mega.close()}
          />
        </div>
        <OfflineBanner />
      </header>
    </div>
  );
}
