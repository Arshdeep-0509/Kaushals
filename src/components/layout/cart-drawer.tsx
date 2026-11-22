'use client';

import Link from 'next/link';
import { Minus, Plus, ShoppingBag } from 'lucide-react';

import { MAX_LINE_QUANTITY, useCart, type CartLine } from '@/components/cart/cart-store';
import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { PriceTag } from '@/components/common/price-tag';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { FREE_SHIPPING_THRESHOLD, MEGA_MENU, ROUTES } from '@/lib/constants';
import { formatINR } from '@/lib/utils';

import { useUI } from './ui-provider';

const CATEGORY_LINKS = MEGA_MENU.columns[0]?.links.filter((l) => l.href !== ROUTES.shop) ?? [];

function FreeShippingProgress({ subtotal }: { subtotal: number }) {
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div className="flex flex-col gap-2.5 bg-ivory px-7 py-4">
      <p className="text-[13px] text-brown" aria-live="polite">
        {remaining > 0 ? (
          <>
            You are <strong className="font-medium">{formatINR(remaining)}</strong> away from free
            shipping
          </>
        ) : (
          <>You have unlocked free shipping</>
        )}
      </p>
      <div
        role="progressbar"
        aria-label="Progress to free shipping"
        aria-valuemin={0}
        aria-valuemax={FREE_SHIPPING_THRESHOLD}
        aria-valuenow={Math.min(subtotal, FREE_SHIPPING_THRESHOLD)}
        className="h-[3px] bg-gold-soft"
      >
        <div
          className="h-full bg-gold transition-[width] duration-(--duration-slow) ease-luxe"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function CartLineRow({ line }: { line: CartLine }) {
  const { updateQty, removeLine } = useCart();
  const href = ROUTES.product(line.handle);
  const stepper =
    'grid size-9 cursor-pointer place-items-center text-brown disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <li className="flex gap-4 border-b border-sand py-5">
      <Link href={href} tabIndex={-1} aria-hidden className="w-24 shrink-0">
        {line.image ? (
          <ImagePlaceholder
            ratio="3/4"
            decorative
            image={line.image}
            sizes="96px"
            className="[&_svg]:hidden"
          />
        ) : (
          <ImagePlaceholder ratio="3/4" label="3:4" decorative className="[&_svg]:hidden" />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Link href={href} className="truncate font-display text-[17px] text-brown hover:text-ink">
          {line.title}
        </Link>
        <p className="text-[13px] text-brown-soft">{line.variantTitle}</p>
        <PriceTag price={line.price} compareAtPrice={line.compareAtPrice} size="sm" />
        <div className="mt-auto flex items-center justify-between pt-1">
          <div
            className="flex items-center border border-line"
            role="group"
            aria-label={`Quantity for ${line.title}`}
          >
            <button
              type="button"
              aria-label="Decrease quantity"
              className={stepper}
              disabled={line.quantity <= 1}
              onClick={() => updateQty(line.id, line.quantity - 1)}
            >
              <Minus className="size-4" strokeWidth={1.4} aria-hidden />
            </button>
            <span aria-live="polite" className="min-w-7 text-center text-sm">
              {line.quantity}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              className={stepper}
              disabled={line.quantity >= MAX_LINE_QUANTITY}
              onClick={() => updateQty(line.id, line.quantity + 1)}
            >
              <Plus className="size-4" strokeWidth={1.4} aria-hidden />
            </button>
          </div>
          <button
            type="button"
            onClick={() => removeLine(line.id)}
            className="min-h-9 cursor-pointer text-xs tracking-[0.14em] text-brown-soft uppercase underline underline-offset-4 hover:text-brown"
          >
            Remove<span className="sr-only"> {line.title}</span>
          </button>
        </div>
      </div>
    </li>
  );
}

/** md+: right drawer, white, min(440px, 100vw). Mobile uses the /cart page. */
export function CartDrawer() {
  const ui = useUI();
  const { lines, count, subtotal } = useCart();
  const open = ui.isOpen('cart');

  return (
    <Sheet open={open} onOpenChange={(next) => ui.setOverlay('cart', next)}>
      <SheetContent
        side="right"
        onCloseAutoFocus={ui.restoreFocus}
        className="w-[min(440px,100vw)] max-w-none bg-white"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-gold-soft py-5 pr-16 pl-7">
          <SheetTitle className="font-display text-2xl font-normal text-brown">
            Your Bag <span className="font-sans text-sm text-brown-soft">({count})</span>
          </SheetTitle>
        </div>
        <SheetDescription className="sr-only">
          Review the items in your bag before checkout.
        </SheetDescription>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4.5 p-8 text-center">
            <ShoppingBag className="size-10 text-gold-deep" strokeWidth={1.2} aria-hidden />
            <p className="font-display text-[22px] text-brown">Your bag is empty</p>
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
            <FreeShippingProgress subtotal={subtotal.amount} />
            <ul className="min-h-0 flex-1 overflow-y-auto px-7 py-2" aria-label="Items in your bag">
              {lines.map((line) => (
                <CartLineRow key={line.id} line={line} />
              ))}
            </ul>
            <div className="flex shrink-0 flex-col gap-3 border-t border-gold-soft px-7 pt-5 pb-7">
              <div className="flex justify-between text-base text-brown">
                <span>Subtotal</span>
                <span className="font-medium">{formatINR(subtotal.amount)}</span>
              </div>
              <p className="text-xs text-brown-soft">
                Shipping, taxes and discount codes are applied at checkout.
              </p>
              <Button asChild size="full" className="h-[54px]">
                <Link href={ROUTES.cart}>Checkout</Link>
              </Button>
              <Link
                href={ROUTES.cart}
                className="flex min-h-11 items-center justify-center text-[13px] font-medium tracking-[0.18em] text-brown uppercase underline-offset-[5px] hover:underline"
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
