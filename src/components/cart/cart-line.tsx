'use client';

import Link from 'next/link';
import { Minus, Plus, X } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { MAX_LINE_QUANTITY } from '@/lib/cart/math';
import type { CartLine } from '@/lib/cart/types';
import { ROUTES } from '@/lib/constants';
import { cn, discountPercent, formatINR } from '@/lib/utils';

import { SizeSwitcher } from './size-switcher';

type CartLineItemProps = {
  line: CartLine;
  /** An action on this line is in flight: dim it and disable its controls. */
  busy: boolean;
  onQuantity: (quantity: number) => void;
  onSize: (variantId: string) => void;
  onRemove: () => void;
  onWishlist: () => void;
};

const textButton =
  'min-h-11 cursor-pointer text-xs tracking-[0.14em] text-brown-soft uppercase underline underline-offset-4 hover:text-brown disabled:cursor-not-allowed';

function Stepper({
  line,
  busy,
  onQuantity,
  className,
  buttonClassName,
}: {
  line: CartLine;
  busy: boolean;
  onQuantity: (quantity: number) => void;
  className?: string;
  buttonClassName?: string;
}) {
  const max = Math.min(MAX_LINE_QUANTITY, line.merchandise.quantityAvailable);
  const button = cn(
    'grid cursor-pointer place-items-center text-brown transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
    buttonClassName,
  );
  return (
    <div
      role="group"
      aria-label={`Quantity for ${line.merchandise.title}, ${line.merchandise.colour}, ${line.merchandise.size}`}
      className={cn('flex items-center border border-line', className)}
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        className={button}
        disabled={busy || line.quantity <= 1 || !line.merchandise.available}
        onClick={() => onQuantity(line.quantity - 1)}
      >
        <Minus className="size-4" strokeWidth={1.4} aria-hidden />
      </button>
      <span aria-live="polite" className="min-w-8 text-center tabular-nums">
        {line.quantity}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        className={button}
        disabled={busy || line.quantity >= max || !line.merchandise.available}
        onClick={() => onQuantity(line.quantity + 1)}
      >
        <Plus className="size-4" strokeWidth={1.4} aria-hidden />
      </button>
    </div>
  );
}

/**
 * One bag line. md+: image, eyebrow + name + "Colour: Ivory · Size: M ▾", stepper, Remove,
 * Move to wishlist, prices on the right. Mobile: compact card with a remove X, a size chip
 * (bottom sheet) and a 34px stepper, prices under them.
 */
export function CartLineItem({
  line,
  busy,
  onQuantity,
  onSize,
  onRemove,
  onWishlist,
}: CartLineItemProps) {
  const { merchandise: item } = line;
  const href = ROUTES.product(item.productHandle);
  const off = discountPercent(item.price, item.compareAtPrice);
  const lineTotal = item.price.amount * line.quantity;
  const compareTotal = item.compareAtPrice ? item.compareAtPrice.amount * line.quantity : null;

  return (
    <article
      aria-label={`${item.title}, ${item.colour}, ${item.size}`}
      aria-busy={busy || undefined}
      className={cn(
        'flex gap-3.5 border-b border-gold-soft py-[18px] transition-opacity duration-(--duration-fast) md:gap-6 md:py-6 lg:py-7',
        busy && 'opacity-60',
      )}
    >
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden
        className="w-24 shrink-0 md:w-[120px] lg:w-[140px]"
      >
        {item.image ? (
          <ImagePlaceholder
            ratio="3/4"
            image={item.image}
            label="3:4"
            sizes="(min-width: 1024px) 140px, (min-width: 768px) 120px, 96px"
            decorative
          />
        ) : (
          <ImagePlaceholder ratio="3/4" label="3:4" decorative />
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 md:gap-2">
        <p className="hidden text-[11px] tracking-[0.2em] text-brown-soft uppercase md:block">
          {item.productType}
        </p>
        <div className="flex items-start justify-between gap-2">
          <Link
            href={href}
            className="font-display text-base leading-snug text-brown hover:text-ink md:text-[19px] lg:text-[22px]"
          >
            {item.title}
          </Link>
          <button
            type="button"
            onClick={onRemove}
            disabled={busy}
            aria-label={`Remove ${item.title}`}
            className="-mt-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center text-brown-soft hover:text-brown md:hidden"
          >
            <X className="size-4" strokeWidth={1.4} aria-hidden />
          </button>
        </div>

        <p className="text-[13px] text-brown-soft md:text-sm">
          Colour: {item.colour}
          <span className="hidden md:inline">
            {' · '}
            <SizeSwitcher
              line={line}
              disabled={busy || !item.available}
              onChange={onSize}
              className="min-h-11 text-brown underline decoration-gold underline-offset-4"
            />
          </span>
        </p>

        {!item.available ? (
          <p role="alert" className="text-[13px] font-medium text-sale">
            Sold out — remove to continue
          </p>
        ) : null}

        {/* Mobile: size chip + small stepper. */}
        <div className="flex flex-wrap items-center gap-2 md:hidden">
          <SizeSwitcher
            line={line}
            disabled={busy || !item.available}
            onChange={onSize}
            className="relative h-[34px] bg-sand px-2.5 text-[13px] text-brown after:absolute after:inset-x-0 after:-inset-y-[5px] after:content-['']"
          />
          <Stepper
            line={line}
            busy={busy}
            onQuantity={onQuantity}
            className="h-[34px] text-sm"
            buttonClassName="relative h-8 w-[34px] after:absolute after:inset-x-0 after:-inset-y-[6px] after:content-['']"
          />
        </div>
        <p className="mt-auto flex flex-wrap items-baseline gap-1.5 text-[15px] md:hidden">
          <span className="font-medium">{formatINR(lineTotal)}</span>
          {compareTotal ? (
            <>
              <s className="text-xs text-brown-soft">{formatINR(compareTotal)}</s>
              <span className="text-xs text-sale">{off}% OFF</span>
            </>
          ) : null}
        </p>

        {/* md+: stepper, Remove, Move to wishlist. */}
        <div className="mt-auto hidden flex-wrap items-center gap-5 md:flex">
          <Stepper
            line={line}
            busy={busy}
            onQuantity={onQuantity}
            className="text-[15px]"
            buttonClassName="size-11"
          />
          <button type="button" onClick={onRemove} disabled={busy} className={textButton}>
            Remove<span className="sr-only"> {item.title}</span>
          </button>
          <button type="button" onClick={onWishlist} disabled={busy} className={textButton}>
            Move to wishlist
          </button>
        </div>
        <button
          type="button"
          onClick={onWishlist}
          disabled={busy}
          className={cn(textButton, 'self-start text-[12px] tracking-[0.12em] md:hidden')}
        >
          Move to wishlist
        </button>
      </div>

      <div className="hidden shrink-0 flex-col items-end gap-1 text-base md:flex">
        <span className="font-medium">{formatINR(lineTotal)}</span>
        {compareTotal ? (
          <>
            <s className="text-[13px] text-brown-soft">{formatINR(compareTotal)}</s>
            <span className="text-[13px] text-sale">({off}% OFF)</span>
          </>
        ) : null}
      </div>
    </article>
  );
}
