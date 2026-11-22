import type { Money } from '@/lib/types';
import { cn, discountPercent, formatINR } from '@/lib/utils';

type PriceTagProps = {
  price: Money;
  compareAtPrice?: Money | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const sizeClasses = {
  sm: { price: 'text-sm font-medium', secondary: 'text-xs' },
  md: { price: 'text-price', secondary: 'text-[13px]' },
  lg: { price: 'text-xl font-medium md:text-[22px]', secondary: 'text-[15px]' },
} as const;

/** Price, struck compare-at price and "(XX% OFF)". Screen readers hear which is which. */
export function PriceTag({ price, compareAtPrice, size = 'md', className }: PriceTagProps) {
  const off = discountPercent(price, compareAtPrice);
  const s = sizeClasses[size];

  if (off === null || !compareAtPrice) {
    return (
      <p className={cn('text-brown', s.price, className)}>
        <span className="sr-only">Price </span>
        {formatINR(price.amount)}
      </p>
    );
  }

  return (
    <p className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-brown', className)}>
      <span className={s.price}>
        <span className="sr-only">Sale price </span>
        {formatINR(price.amount)}
      </span>
      <s className={cn('text-brown-soft', s.secondary)}>
        <span className="sr-only">Original price </span>
        {formatINR(compareAtPrice.amount)}
      </s>
      <span className={cn('font-medium text-sale', s.secondary)}>({off}% OFF)</span>
    </p>
  );
}
