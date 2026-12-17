'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  CircleHelp,
  Heart,
  MessageCircle,
  Search,
  ShoppingBag,
  Truck,
  User,
  X,
  type LucideIcon,
} from 'lucide-react';

import { CartBadge } from '@/components/cart/cart-badge';
import { useCartCount } from '@/components/cart/cart-provider';
import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { Wordmark } from '@/components/common/wordmark';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, MEGA_MENU, ROUTES } from '@/lib/constants';
import { CONTACT_LINKS } from '@/lib/contact';

import { loginHref } from '@/lib/auth/next-path';
import { useSession } from '@/lib/auth/session-provider';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

import { useUI } from './ui-provider';

const SERVICE_LINKS: { label: string; href: string; icon: LucideIcon; external?: boolean }[] = [
  { label: 'Sign in / My account', href: ROUTES.account, icon: User },
  { label: 'Track my order', href: ROUTES.account, icon: Truck },
  { label: 'Help & FAQ', href: ROUTES.page('faq'), icon: CircleHelp },
  { label: 'Chat on WhatsApp', href: CONTACT_LINKS.whatsapp, icon: MessageCircle, external: true },
];

const pill =
  'flex h-10 items-center rounded-full border border-line bg-white px-4 text-sm text-brown hover:border-brown';

/** < md: full-screen left sheet. */
export function MobileMenu({ open }: { open: boolean }) {
  const ui = useUI();
  const count = useCartCount();
  const { session } = useSession();
  const wishlistCount = useWishlist().count;
  const [categories, featured, occasions] = MEGA_MENU.columns;

  return (
    <Sheet open={open} onOpenChange={(next) => ui.setOverlay('menu', next)}>
      <SheetContent
        side="left"
        showCloseButton={false}
        aria-describedby={undefined}
        onCloseAutoFocus={ui.restoreFocus}
        className="w-screen max-w-none overflow-y-auto bg-ivory shadow-none"
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="sticky top-0 z-[2] grid h-15 shrink-0 grid-cols-[44px_1fr_44px] items-center border-b border-gold-soft bg-ivory px-2">
          <SheetClose
            aria-label="Close menu"
            className="grid size-11 cursor-pointer place-items-center text-brown"
          >
            <X className="size-[22px]" strokeWidth={1.4} aria-hidden />
          </SheetClose>
          <div className="flex justify-center">
            <Wordmark />
          </div>
          <Link
            href={ROUTES.cart}
            aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`}
            className="relative grid size-11 place-items-center text-brown"
          >
            <ShoppingBag className="size-[22px]" strokeWidth={1.4} aria-hidden />
            <CartBadge className="top-1.5 right-1" />
          </Link>
        </div>

        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => ui.openOverlay('search')}
          className="mx-5 mt-4 mb-2 flex h-12 shrink-0 cursor-pointer items-center gap-3 border border-gold-soft bg-white px-3.5 text-left text-[15px] text-brown-soft"
        >
          <Search className="size-5 text-brown" strokeWidth={1.4} aria-hidden />
          Search kurti, lehenga, saree…
        </button>

        {/* Sheet content mounts on open, so this stagger replays every time the menu opens. */}
        <Stagger trigger="mount" interval={0.05} count={6}>
          <nav aria-label="Categories" className="flex flex-col px-5 py-2">
            {categories?.links.map((link) => (
              <StaggerItem key={link.href} variant="menuItem">
                <Link
                  href={link.href}
                  className="flex min-h-22 items-center gap-4 border-b border-gold-soft text-brown"
                >
                  <ImagePlaceholder
                    ratio="3/4"
                    label="3:4"
                    decorative
                    className="w-14 shrink-0 [&_svg]:hidden"
                  />
                  <span className="flex-1 font-display text-[22px]">{link.label}</span>
                  <ChevronRight className="size-5" strokeWidth={1.4} aria-hidden />
                </Link>
              </StaggerItem>
            ))}
          </nav>

          <Accordion type="multiple" defaultValue={['occasion']} className="px-5">
            {[
              { value: 'occasion', column: occasions },
              { value: 'featured', column: featured },
            ].map(({ value, column }) =>
              column ? (
                <StaggerItem key={value} variant="menuItem">
                  <AccordionItem value={value}>
                    <AccordionTrigger>{column.title}</AccordionTrigger>
                    <AccordionContent className="flex flex-wrap gap-2 pb-4">
                      {column.links.map((link) => (
                        <Link key={link.href} href={link.href} className={pill}>
                          {link.label}
                        </Link>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                </StaggerItem>
              ) : null,
            )}
          </Accordion>
        </Stagger>

        <nav aria-label="Account and help" className="flex flex-col px-5 py-4 text-[15px]">
          {SERVICE_LINKS.map(({ label, href, icon: Icon, external }, index) => (
            <React.Fragment key={label}>
              <Link
                href={href === ROUTES.account && !session ? loginHref(href) : href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="flex min-h-12 items-center gap-3.5 text-brown"
              >
                <Icon className="size-5" strokeWidth={1.4} aria-hidden />
                {index === 0 && session ? `Hello, ${session.firstName}` : label}
              </Link>
              {/* Under the account link: the wishlist (not in the tab bar). */}
              {index === 0 ? (
                <Link
                  href={ROUTES.wishlist}
                  className="flex min-h-12 items-center gap-3.5 text-brown"
                >
                  <Heart className="size-5" strokeWidth={1.4} aria-hidden />
                  Wishlist ({wishlistCount})
                </Link>
              ) : null}
            </React.Fragment>
          ))}
        </nav>

        <div className="mt-auto flex items-center justify-between border-t border-gold-soft p-5 text-[13px] text-brown-soft">
          <span>
            Follow{' '}
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-medium text-brown-soft"
            >
              {INSTAGRAM_HANDLE}
            </a>
          </span>
          <span>INR ₹ · India</span>
        </div>
      </SheetContent>
    </Sheet>
  );
}
