'use client';

import * as React from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';

import { useCart } from '@/components/cart/cart-provider';
import { FreeShippingProgress } from '@/components/cart/free-shipping';
import { useCheckout } from '@/components/cart/use-checkout';
import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { PriceTag } from '@/components/common/price-tag';
import { Button } from '@/components/ui/button';
import { useMoveToWishlist } from '@/components/wishlist/use-move-to-wishlist';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { MAX_LINE_QUANTITY } from '@/lib/cart/math';
import type { CartLine } from '@/lib/cart/types';
import { MEGA_MENU, ROUTES } from '@/lib/constants';
import { cn, formatINR } from '@/lib/utils';

import { useUI } from './ui-provider';
import { blockedOffline } from '@/lib/online';
import { commerce, itemsFromLines, track } from '@/lib/analytics';

const CATEGORY_LINKS = MEGA_MENU.columns[0]?.links.filter((l) => l.href !== ROUTES.shop) ?? [];
/** Matches --duration-base: the row collapses before the line is removed. */
const COLLAPSE_MS = 300;
/** How long "Removed … Undo" stays. */
const UNDO_MS = 8000;

/** A line that just left the bag, with how to bring it back. */
type Departed = { line: CartLine; moved: boolean; undo: () => void };

function CartLineRow({
  line,
  onDeparted,
}: {
  line: CartLine;
  onDeparted: (departed: Departed) => void;
}) {
  const cart = useCart();
  const moveToWishlist = useMoveToWishlist();
  const { merchandise: item } = line;
  const [leaving, setLeaving] = React.useState(false);
  const href = ROUTES.product(item.productHandle);
  const max = Math.min(MAX_LINE_QUANTITY, item.quantityAvailable);
  const stepper =
    'grid size-9 cursor-pointer place-items-center text-brown transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

  /** Collapses the row, then runs `leave` (which takes the line out of the bag). */
  const collapse = (leave: () => void) => {
    setLeaving(true);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(leave, reduced ? 0 : COLLAPSE_MS);
  };

  const remove = () => {
    if (blockedOffline('bag')) return;
    collapse(() => {
      void cart.removeLine(line.id);
      const { variantId, ...preview } = line.merchandise;
      onDeparted({
        line,
        moved: false,
        undo: () => void cart.addToCart(variantId, line.quantity, preview),
      });
    });
  };

  const move = () => {
    if (blockedOffline('bag')) return;
    collapse(() => {
      void moveToWishlist(line).then((undo) => {
        if (undo) onDeparted({ line, moved: true, undo });
        else setLeaving(false); // the bag could not change: show the row again
      });
    });
  };

  return (
    // Height to 0 via grid rows (the one allowed height animation: a user-driven collapse).
    <li
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-(--duration-base) ease-luxe',
        leaving ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr]',
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="flex gap-4 border-b border-sand py-5">
          <Link href={href} tabIndex={-1} aria-hidden className="w-24 shrink-0">
            {item.image ? (
              <ImagePlaceholder
                ratio="3/4"
                decorative
                image={item.image}
                sizes="96px"
                className="[&_span]:hidden [&_svg]:hidden"
              />
            ) : (
              <ImagePlaceholder ratio="3/4" label="3:4" decorative className="[&_svg]:hidden" />
            )}
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Link href={href} className="truncate font-display text-17 text-brown hover:text-ink">
              {item.title}
            </Link>
            <p className="text-13 text-brown-soft">
              {item.colour} · {item.size}
            </p>
            <PriceTag price={item.price} compareAtPrice={item.compareAtPrice} size="sm" />
            {!item.available ? (
              <p className="text-xs font-medium text-sale">Sold out — remove to continue</p>
            ) : line.quantity >= item.quantityAvailable ? (
              <p className="text-xs text-sale">Only {item.quantityAvailable} left</p>
            ) : null}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 pt-1">
              <div
                className="flex items-center border border-line"
                role="group"
                aria-label={`Quantity for ${item.title}, ${item.colour}, ${item.size}`}
              >
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  className={stepper}
                  disabled={line.quantity <= 1 || leaving}
                  onClick={() => void cart.updateLine(line.id, line.quantity - 1)}
                >
                  <Minus className="size-4" strokeWidth={1.4} aria-hidden />
                </button>
                <span aria-live="polite" className="min-w-7 text-center text-sm tabular-nums">
                  {line.quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  className={stepper}
                  disabled={line.quantity >= max || leaving}
                  onClick={() => void cart.updateLine(line.id, line.quantity + 1)}
                >
                  <Plus className="size-4" strokeWidth={1.4} aria-hidden />
                </button>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={move}
                  disabled={leaving}
                  className="min-h-11 cursor-pointer px-1 text-xs tracking-[0.14em] text-brown-soft uppercase underline underline-offset-4 hover:text-brown"
                >
                  Move to wishlist<span className="sr-only"> {item.title}</span>
                </button>
                <button
                  type="button"
                  onClick={remove}
                  disabled={leaving}
                  className="min-h-11 cursor-pointer px-1 text-xs tracking-[0.14em] text-brown-soft uppercase underline underline-offset-4 hover:text-brown"
                >
                  Remove<span className="sr-only"> {item.title}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/** md+: right drawer, white, min(440px, 100vw). Mobile uses the /cart page instead. */
export function CartDrawer() {
  const ui = useUI();
  const { cart, count, isUpdating } = useCart();
  const open = ui.isOpen('cart');
  const listRef = React.useRef<HTMLUListElement>(null);
  const undoRef = React.useRef<HTMLButtonElement>(null);
  const lines = cart?.lines ?? [];
  const checkout = useCheckout(cart);

  // view_cart each time the drawer opens on a bag with pieces in it.
  const linesRef = React.useRef(lines);
  React.useEffect(() => {
    linesRef.current = lines;
  });
  React.useEffect(() => {
    if (open && linesRef.current.length) {
      track('view_cart', commerce(itemsFromLines(linesRef.current)));
    }
  }, [open]);

  // Undo lives in the drawer, not a toast: the modal drawer makes everything outside it
  // inert, so a toast's button could not be reached or clicked while the drawer is open.
  const [removed, setRemoved] = React.useState<Departed | null>(null);
  React.useEffect(() => {
    if (!removed) return;
    undoRef.current?.focus();
    const timer = window.setTimeout(() => setRemoved(null), UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [removed]);

  const undo = () => {
    if (!removed) return;
    removed.undo();
    setRemoved(null);
  };

  return (
    <Sheet open={open} onOpenChange={(next) => ui.setOverlay('cart', next)}>
      <SheetContent
        side="right"
        showCloseButton={false}
        onCloseAutoFocus={ui.restoreFocus}
        className="w-[min(440px,100vw)] max-w-none bg-white"
      >
        <div className="flex h-18 shrink-0 items-center justify-between border-b border-gold-soft pr-3 pl-7">
          <SheetTitle className="font-display text-2xl font-normal text-brown">
            Your Bag{' '}
            <span className="font-sans text-13 text-brown-soft">
              ({count})<span className="sr-only"> {count === 1 ? 'piece' : 'pieces'}</span>
            </span>
          </SheetTitle>
          <SheetClose className="grid size-11 cursor-pointer place-items-center text-brown transition-colors hover:bg-sand">
            <X className="size-5" strokeWidth={1.4} aria-hidden />
            <span className="sr-only">Close bag</span>
          </SheetClose>
        </div>
        <SheetDescription className="sr-only">
          Review the items in your bag before checkout.
        </SheetDescription>

        {removed ? (
          <div
            role="status"
            className="flex shrink-0 items-center justify-between gap-3 border-b border-gold-soft bg-sand/60 py-2 pr-4 pl-7 text-13 text-brown"
          >
            <span className="min-w-0 truncate">
              {removed.moved ? 'Moved to wishlist' : 'Removed'} {removed.line.merchandise.title} ·{' '}
              {removed.line.merchandise.colour} · {removed.line.merchandise.size}
            </span>
            <button
              ref={undoRef}
              type="button"
              onClick={undo}
              className="min-h-11 shrink-0 cursor-pointer px-2 text-xs font-medium tracking-[0.16em] uppercase underline decoration-gold underline-offset-4 hover:text-ink"
            >
              Undo
            </button>
          </div>
        ) : null}

        {!cart || lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4.5 p-8 text-center">
            <ShoppingBag className="size-10 text-gold-deep" strokeWidth={1} aria-hidden />
            <p className="font-display text-22 text-brown">Your bag is empty</p>
            <p className="text-sm text-brown-soft">Begin with one of our collections.</p>
            <div className="flex w-full max-w-[260px] flex-col gap-2.5">
              {CATEGORY_LINKS.map((c) => (
                <Button key={c.href} asChild variant="outline" size="full">
                  <Link href={c.href}>Shop {c.label}</Link>
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <FreeShippingProgress cart={cart} variant="drawer" />
            <ul
              ref={listRef}
              tabIndex={-1}
              className="min-h-0 flex-1 overflow-y-auto px-7 py-2 outline-none"
              aria-label="Items in your bag"
              // Busy until the server has saved every pending change.
              aria-busy={isUpdating || undefined}
            >
              {lines.map((line) => (
                <CartLineRow
                  key={line.id}
                  line={line}
                  // The row (and its focused button) is going: focus moves to Undo.
                  onDeparted={setRemoved}
                />
              ))}
            </ul>
            <div className="flex shrink-0 flex-col gap-3 border-t border-gold-soft px-7 pt-5 pb-7">
              <div className="flex justify-between text-base text-brown">
                <span>Subtotal</span>
                <span className="font-medium" aria-live="polite">
                  {formatINR(cart.cost.subtotal.amount)}
                </span>
              </div>
              <p className="text-xs text-brown-soft">
                Shipping, taxes and discount codes are applied at checkout.
              </p>
              <Button
                size="full"
                disabled={checkout.disabled}
                onClick={() => void checkout.go()}
                className="h-13"
              >
                Checkout
              </Button>
              <Link
                href={ROUTES.cart}
                className="flex min-h-11 items-center justify-center text-13 font-medium tracking-[0.18em] text-brown uppercase underline-offset-[5px] hover:underline"
              >
                View bag
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
