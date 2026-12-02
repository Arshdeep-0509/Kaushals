'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Search, Share2, ShoppingBag } from 'lucide-react';

import { useCartCount } from '@/components/cart/cart-store';
import { Wordmark } from '@/components/common/wordmark';
import { useUI } from '@/components/layout/ui-provider';
import { notify } from '@/components/ui/notify';
import { ROUTES } from '@/lib/constants';
import { LAST_LISTING_KEY } from '@/lib/last-listing';

const iconButton =
  'relative grid size-11 cursor-pointer place-items-center text-brown transition-opacity duration-(--duration-fast) hover:opacity-80';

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
    <div className="sticky top-0 z-(--z-header) grid h-14 grid-cols-[44px_1fr_44px_44px_44px] items-center gap-0.5 border-b border-gold-soft bg-ivory/96 px-1.5 backdrop-blur-md md:hidden">
      <Link href={ROUTES.shop} onClick={back} aria-label={backLabel} className={iconButton}>
        <ChevronLeft className="size-[22px]" strokeWidth={1.4} aria-hidden />
      </Link>
      <Wordmark className="justify-self-center [font-size:17px]! [letter-spacing:0.26em]!" />
      <Link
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
      </Link>
      <button type="button" aria-label="Share" onClick={share} className={iconButton}>
        <Share2 className="size-5" strokeWidth={1.4} aria-hidden />
      </button>
      <Link
        href={ROUTES.cart}
        aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`}
        className={iconButton}
      >
        <ShoppingBag className="size-5" strokeWidth={1.4} aria-hidden />
        {count > 0 ? (
          <span
            aria-hidden
            className="absolute top-1.5 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] leading-none font-medium text-ink"
          >
            {count}
          </span>
        ) : null}
      </Link>
    </div>
  );
}
