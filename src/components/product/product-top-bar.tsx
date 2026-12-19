'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Search, Share2, ShoppingBag } from 'lucide-react';

import { CartBadge } from '@/components/cart/cart-badge';
import { useCartCount } from '@/components/cart/cart-provider';
import { Wordmark } from '@/components/common/wordmark';
import { useUI } from '@/components/layout/ui-provider';
import { notify } from '@/components/ui/notify';
import { ROUTES } from '@/lib/constants';
import { LAST_LISTING_KEY } from '@/lib/last-listing';
import { MobileTopBar, topBarAction } from '@/components/layout/mobile-top-bar';

const iconButton = topBarAction;

/**
 * Mobile product page header (replaces the site header below md): back, wordmark, search,
 * share and bag. Back returns to the listing the shopper came from (browser back keeps its
 * scroll and loaded pages), else goes to that listing's URL, else /shop.
 */
export function ProductTopBar({ title, backLabel }: { title: string; backLabel: string }) {
  const router = useRouter();
  const ui = useUI();
  const count = useCartCount();

  const back = (event: React.MouseEvent) => {
    event.preventDefault();
    const last = window.sessionStorage.getItem(LAST_LISTING_KEY);
    if (last && window.history.length > 1) router.back();
    else router.push(last ?? ROUTES.shop);
  };

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // Dismissed: nothing to do.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      notify('Link copied');
    } catch {
      notify('Could not copy the link');
    }
  };

  return (
    <MobileTopBar
      surface="ivory"
      start={
        <Link href={ROUTES.shop} onClick={back} aria-label={backLabel} className={iconButton}>
          <ChevronLeft className="size-[22px]" strokeWidth={1.4} aria-hidden />
        </Link>
      }
      title={<Wordmark size="compact" className="justify-self-center" />}
      end={[
        <Link
          key="search"
          href={ROUTES.search}
          aria-label="Search"
          aria-haspopup="dialog"
          className={iconButton}
          onClick={(event) => {
            event.preventDefault();
            ui.openOverlay('search');
          }}
        >
          <Search className="size-5" strokeWidth={1.4} aria-hidden />
        </Link>,
        <button key="share" type="button" aria-label="Share" onClick={share} className={iconButton}>
          <Share2 className="size-5" strokeWidth={1.4} aria-hidden />
        </button>,
        <Link
          key="bag"
          href={ROUTES.cart}
          aria-label={`Bag, ${count} ${count === 1 ? 'piece' : 'pieces'}`}
          className={iconButton}
        >
          <ShoppingBag className="size-5" strokeWidth={1.4} aria-hidden />
          <CartBadge className="top-1.5 right-1" />
        </Link>,
      ]}
    />
  );
}
