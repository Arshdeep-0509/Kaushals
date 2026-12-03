'use client';

import * as React from 'react';
import { ChevronDown, ShoppingBag } from 'lucide-react';

import { AnimatedValue } from '@/components/cart/animated-value';
import { DiscountCodeForm } from '@/components/cart/discount-code';
import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { useIsMobile } from '@/hooks/use-media-query';
import { includedTax } from '@/lib/cart/math';
import type { Cart } from '@/lib/cart/types';
import { cn, formatINR } from '@/lib/utils';

function Lines({ cart }: { cart: Cart }) {
  return (
    <ul aria-label="Items" className="flex flex-col gap-4">
      {cart.lines.map((line) => (
        <li key={line.id} className="flex items-center gap-3.5">
          <div className="relative w-14 shrink-0 border border-handle lg:w-16">
            {line.merchandise.image ? (
              <ImagePlaceholder
                ratio="3/4"
                image={line.merchandise.image}
                label=""
                sizes="64px"
                decorative
              />
            ) : (
              <ImagePlaceholder ratio="3/4" label="" decorative />
            )}
            <span className="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-brown px-1 text-[11px] text-ivory">
              {line.quantity}
              <span className="sr-only"> ×</span>
            </span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-sm">{line.merchandise.title}</span>
            <span className="text-xs text-brown-soft">
              {line.merchandise.colour} · {line.merchandise.size}
            </span>
          </div>
          <span className="text-sm tabular-nums">
            {formatINR(line.merchandise.price.amount * line.quantity)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Totals({ cart }: { cart: Cart }) {
  const { cost } = cart;
  return (
    <div className="flex flex-col gap-2 border-t border-handle pt-3.5 text-sm">
      <dl className="flex flex-col gap-2">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>
            <AnimatedValue>{formatINR(cost.subtotal.amount)}</AnimatedValue>
          </dd>
        </div>
        {cost.discountTotal.amount > 0 ? (
          <div className="flex justify-between text-success">
            <dt>Discount</dt>
            <dd>
              <AnimatedValue>{`− ${formatINR(cost.discountTotal.amount)}`}</AnimatedValue>
            </dd>
          </div>
        ) : null}
        <div className="flex justify-between">
          <dt>Shipping</dt>
          <dd>Free</dd>
        </div>
        <div className="mt-1 flex items-baseline justify-between text-[17px] font-medium lg:text-xl">
          <dt>Total</dt>
          <dd>
            <span className="mr-1.5 text-xs font-normal text-brown-soft">INR</span>
            <AnimatedValue>{formatINR(cost.total.amount)}</AnimatedValue>
          </dd>
        </div>
      </dl>
      <p className="text-xs text-brown-soft">
        Including {formatINR(includedTax(cost.total.amount))} in taxes
      </p>
    </div>
  );
}

/** Lines, discount code and totals: the desktop sidebar and the collapsible panel's body. */
export function OrderSummaryPanel({ cart, className }: { cart: Cart; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-5', className)}>
      <Lines cart={cart} />
      <DiscountCodeForm cart={cart} />
      <Totals cart={cart} />
    </div>
  );
}

/**
 * Below lg: "Show / Hide order summary" bar (sand) with the total; open by default on
 * tablet, closed on mobile.
 */
export function OrderSummaryToggle({ cart }: { cart: Cart }) {
  const isMobile = useIsMobile();
  const [choice, setChoice] = React.useState<boolean | null>(null);
  const open = choice ?? !isMobile;
  const id = React.useId();

  return (
    <div className="border-b border-handle bg-sand lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setChoice(!open)}
        className="mx-auto flex h-14 w-full max-w-[600px] cursor-pointer items-center justify-between px-5 text-sm text-brown md:h-[60px] md:px-0"
      >
        <span className="flex items-center gap-2">
          <ShoppingBag className="size-[18px]" strokeWidth={1.4} aria-hidden />
          {open ? 'Hide order summary' : 'Show order summary'}
          <ChevronDown
            className={cn(
              'size-4 transition-transform duration-(--duration-base) ease-luxe',
              open && 'rotate-180',
            )}
            strokeWidth={1.4}
            aria-hidden
          />
        </span>
        <span className="text-[17px] font-medium tabular-nums">
          {formatINR(cart.cost.total.amount)}
        </span>
      </button>
      <div id={id} hidden={!open} className="mx-auto max-w-[600px] px-5 pt-1 pb-5 md:px-0">
        <OrderSummaryPanel cart={cart} />
      </div>
    </div>
  );
}
