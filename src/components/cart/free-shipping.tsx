import { remainingForFreeShipping } from '@/lib/cart/math';
import type { Cart } from '@/lib/cart/types';
import { FREE_SHIPPING_THRESHOLD } from '@/lib/constants';
import { cn, formatINR } from '@/lib/utils';

const FRAME = {
  /** Cart drawer: ivory strip. */
  drawer: 'bg-ivory px-7 py-4 text-[13px]',
  /** Bag page md+: white card with a gold-soft border. */
  card: 'border border-gold-soft bg-white px-5 py-4 text-sm',
  /** Bag page mobile: full-width white strip. */
  strip: 'border-b border-gold-soft bg-white px-5 py-3.5 text-[13px]',
} as const;

/**
 * "You are ₹X away from free shipping" (mobile: "Add ₹X more…") or "You’ve unlocked free
 * shipping", over a 3px gold bar that grows with a transform, not width.
 */
export function FreeShippingProgress({
  cart,
  variant,
  className,
}: {
  cart: Cart;
  variant: keyof typeof FRAME;
  className?: string;
}) {
  const remaining = remainingForFreeShipping(cart);
  const subtotal = cart.cost.subtotal.amount;
  const progress = Math.min(1, subtotal / FREE_SHIPPING_THRESHOLD);
  const amount = <strong className="font-medium">{formatINR(remaining)}</strong>;

  return (
    <div className={cn('flex shrink-0 flex-col gap-2.5', FRAME[variant], className)}>
      <p className={remaining > 0 ? 'text-brown' : 'text-success'} aria-live="polite">
        {remaining === 0 ? (
          <>You’ve unlocked free shipping</>
        ) : variant === 'strip' ? (
          <>Add {amount} more for free shipping</>
        ) : (
          <>You are {amount} away from free shipping</>
        )}
      </p>
      <div
        role="progressbar"
        aria-label="Progress to free shipping"
        aria-valuemin={0}
        aria-valuemax={FREE_SHIPPING_THRESHOLD}
        aria-valuenow={Math.min(subtotal, FREE_SHIPPING_THRESHOLD)}
        className="h-[3px] overflow-hidden bg-gold-soft"
      >
        <div
          className="h-full origin-left bg-gold transition-[scale] duration-(--duration-slow) ease-luxe"
          style={{ scale: `${progress} 1` }}
        />
      </div>
    </div>
  );
}
