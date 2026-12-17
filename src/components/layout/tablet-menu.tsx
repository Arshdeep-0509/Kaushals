'use client';

import Link from 'next/link';
import { ChevronRight, Heart, X } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { Wordmark } from '@/components/common/wordmark';
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, MEGA_MENU, ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { useSession } from '@/lib/auth/session-provider';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

import { useUI } from './ui-provider';

const heading = 'mb-1.5 text-xs font-medium tracking-[0.22em] text-brown-soft uppercase';

/** md–lg: 440px left drawer. */
export function TabletMenu({ open }: { open: boolean }) {
  const ui = useUI();
  const { session } = useSession();
  const wishlistCount = useWishlist().count;
  const [categories, featured, occasions] = MEGA_MENU.columns;
  const tile = MEGA_MENU.tiles[0];

  return (
    <Sheet open={open} onOpenChange={(next) => ui.setOverlay('menu', next)}>
      <SheetContent
        side="left"
        showCloseButton={false}
        aria-describedby={undefined}
        onCloseAutoFocus={ui.restoreFocus}
        className="w-[min(440px,100vw)] max-w-none overflow-y-auto bg-ivory"
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="flex h-21 shrink-0 items-center justify-between border-b border-gold-soft pr-4 pl-7">
          <Wordmark />
          <SheetClose
            aria-label="Close menu"
            className="grid size-11 cursor-pointer place-items-center text-brown hover:bg-sand"
          >
            <X className="size-5" strokeWidth={1.4} aria-hidden />
          </SheetClose>
        </div>

        <nav aria-label="Categories" className="flex flex-col px-7 py-5">
          {categories?.links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex min-h-24 items-center gap-4.5 border-b border-gold-soft text-brown"
            >
              <ImagePlaceholder
                ratio="3/4"
                label="3:4"
                decorative
                className="w-15 shrink-0 [&_svg]:hidden"
              />
              <span className="flex-1 font-display text-[26px]">{link.label}</span>
              <ChevronRight className="size-5" strokeWidth={1.4} aria-hidden />
            </Link>
          ))}
        </nav>

        <div className="grid grid-cols-2 gap-6 px-7 py-2">
          {[featured, occasions].map((column) =>
            column ? (
              <nav key={column.title} aria-label={column.title} className="flex flex-col gap-1">
                <h2 className={heading}>
                  {column.title === 'Shop by occasion' ? 'Occasion' : column.title}
                </h2>
                {column.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'flex min-h-10 items-center text-[15px]',
                      link.href === ROUTES.collection('sale') ? 'text-sale' : 'text-brown',
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            ) : null,
          )}
        </div>

        {tile ? (
          <Link href={tile.href} className="mx-7 my-5 flex flex-col gap-2.5 text-brown">
            <ImagePlaceholder ratio="16/9" label="Editorial tile · 16:9" decorative />
            <span className="font-display text-lg">{tile.label}</span>
          </Link>
        ) : null}

        <div className="mt-auto flex flex-col border-t border-gold-soft px-7 pt-4 pb-7 text-[15px]">
          <Link
            href={session ? ROUTES.account : ROUTES.login}
            className="flex min-h-11 items-center text-brown"
          >
            {session ? `Hello, ${session.firstName}` : 'Sign in / My account'}
          </Link>
          <Link href={ROUTES.wishlist} className="flex min-h-11 items-center gap-3 text-brown">
            <Heart className="size-5" strokeWidth={1.4} aria-hidden />
            Wishlist ({wishlistCount})
          </Link>
          <Link href={ROUTES.page('faq')} className="flex min-h-11 items-center text-brown">
            Help &amp; FAQ
          </Link>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center text-[13px] text-brown-soft"
          >
            Follow {INSTAGRAM_HANDLE}
          </a>
        </div>
      </SheetContent>
    </Sheet>
  );
}
