'use client';

import Link from 'next/link';
import { Lock, RotateCcw, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { Cart } from '@/lib/cart/types';
import { ROUTES } from '@/lib/constants';
import { cn, formatINR } from '@/lib/utils';

import { AnimatedValue } from './animated-value';
import { DiscountCodeForm } from './discount-code';
import { useCheckout } from './use-checkout';

/** Lines that sold out after they were added block checkout. */
export const hasSoldOutLines = (cart: Cart) => cart.lines.some((l) => !l.merchandise.available);

export const SOLD_OUT_MESSAGE = 'Remove the sold-out pieces to continue.';

/** MRP savings plus code discounts. */
export function totalSavings(cart: Cart) {
  return (
    cart.cost.compareAtSubtotal.amount - cart.cost.subtotal.amount + cart.cost.discountTotal.amount
  );
}

export function CheckoutButton({
  cart,
  className,
  label,
  messageId,
}: {
  cart: Cart;
  className?: string;
  label: string;
  /** Id of the "remove the sold-out pieces" message shown beside it. */
  messageId: string;
}) {
  const checkout = useCheckout(cart);
  return (
    <Button
      disabled={checkout.disabled}
      aria-describedby={hasSoldOutLines(cart) ? messageId : undefined}
      onClick={() => void checkout.go()}
      className={className}
    >
      {label}
    </Button>
  );
}

function Row({
  label,
  value,
  className,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex justify-between gap-4', className)}>
      <dt>{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}

/** md+: sticky white card with totals, discount code, checkout and trust lines. */
export function OrderSummary({ cart, className }: { cart: Cart; className?: string }) {
  const { cost } = cart;
  const blocked = hasSoldOutLines(cart);
  return (
    <aside
      aria-labelledby="order-summary-title"
      className={cn(
        'flex flex-col gap-[18px] border border-gold-soft bg-white p-6 lg:p-8',
        className,
      )}
    >
      <h2 id="order-summary-title" className="font-display text-2xl text-brown">
        Order Summary
      </h2>
      <dl className="flex flex-col gap-3 text-[15px]">
        <Row
          label="Subtotal"
          value={<AnimatedValue>{formatINR(cost.subtotal.amount)}</AnimatedValue>}
        />
        {cost.discountTotal.amount > 0 ? (
          <Row
            label="Discount"
            className="text-success"
            value={<AnimatedValue>{`− ${formatINR(cost.discountTotal.amount)}`}</AnimatedValue>}
          />
        ) : null}
        <Row
          label="Shipping"
          value={<span className="text-brown-soft">Calculated at checkout</span>}
        />
      </dl>
      <hr className="border-gold-soft" />
      <div>
        <dl>
          <Row
            label="Total"
            className="text-lg font-medium"
            value={<AnimatedValue>{formatINR(cost.total.amount)}</AnimatedValue>}
          />
        </dl>
        <p className="mt-1 text-xs text-brown-soft">Inclusive of all taxes</p>
      </div>
      <DiscountCodeForm cart={cart} />
      <CheckoutButton
        cart={cart}
        label="Proceed to checkout"
        messageId="checkout-blocked"
        // text-sm replaces text-label's size, so its weight and case are restated.
        className="h-14 w-full text-sm font-medium tracking-[0.22em] uppercase"
      />
      {blocked ? (
        <p id="checkout-blocked" role="alert" className="-mt-2 text-[13px] text-sale">
          {SOLD_OUT_MESSAGE}
        </p>
      ) : null}
      <ul className="flex flex-col gap-2 text-[13px] text-brown-soft">
        <li className="flex items-center gap-2">
          <Lock className="size-4 text-gold-deep" strokeWidth={1.4} aria-hidden />
          Secure checkout by Shopify
        </li>
        <li className="flex items-center gap-2">
          <RotateCcw className="size-4 text-gold-deep" strokeWidth={1.4} aria-hidden />
          Easy returns within [X] days
        </li>
      </ul>
    </aside>
  );
}

/** Mobile: "Price details (n items)" card. */
export function PriceDetails({ cart }: { cart: Cart }) {
  const { cost } = cart;
  const mrpDiscount = cost.compareAtSubtotal.amount - cost.subtotal.amount;
  const saved = totalSavings(cart);
  return (
    <section
      aria-labelledby="price-details-title"
      className="flex flex-col gap-3 border border-gold-soft bg-white p-[18px] text-[15px]"
    >
      <h2 id="price-details-title" className="text-xs font-medium tracking-[0.2em] uppercase">
        Price details ({cart.totalQuantity} {cart.totalQuantity === 1 ? 'item' : 'items'})
      </h2>
      <dl className="flex flex-col gap-3">
        <Row
          label="Total MRP"
          value={<AnimatedValue>{formatINR(cost.compareAtSubtotal.amount)}</AnimatedValue>}
        />
        {mrpDiscount > 0 ? (
          <Row
            label="Discount on MRP"
            className="text-success"
            value={<AnimatedValue>{`− ${formatINR(mrpDiscount)}`}</AnimatedValue>}
          />
        ) : null}
        {cost.discountTotal.amount > 0 ? (
          <Row
            label="Coupon discount"
            className="text-success"
            value={<AnimatedValue>{`− ${formatINR(cost.discountTotal.amount)}`}</AnimatedValue>}
          />
        ) : null}
        <Row label="Shipping" value={<span className="text-brown-soft">At checkout</span>} />
      </dl>
      <hr className="border-gold-soft" />
      <dl>
        <Row
          label="Total"
          className="text-[17px] font-medium"
          value={<AnimatedValue>{formatINR(cost.total.amount)}</AnimatedValue>}
        />
      </dl>
      {saved > 0 ? (
        <p className="text-[13px] text-success">You save {formatINR(saved)} on this order</p>
      ) : null}
    </section>
  );
}

/** Mobile trust row: three icons. */
export function TrustRow() {
  const items = [
    { Icon: Lock, label: 'Secure payment', href: ROUTES.page('faq') },
    { Icon: RotateCcw, label: 'Easy returns', href: ROUTES.page('returns') },
    { Icon: Sparkles, label: 'Handcrafted', href: ROUTES.page('craft') },
  ];
  return (
    <ul className="grid grid-cols-3 gap-2 pt-1 text-center text-[11px] text-brown-soft">
      {items.map(({ Icon, label, href }) => (
        <li key={label}>
          <Link
            href={href}
            className="flex min-h-11 flex-col items-center gap-1.5 hover:text-brown"
          >
            <Icon className="size-[22px] text-gold-deep" strokeWidth={1.3} aria-hidden />
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
