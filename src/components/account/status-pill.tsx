import type { FulfillmentStatus } from '@/lib/account/types';
import { cn } from '@/lib/utils';

const TONES: Record<FulfillmentStatus, string> = {
  Processing: 'bg-sand text-brown',
  Packed: 'bg-gold-soft text-brown',
  Shipped: 'bg-gold-soft text-brown',
  Delivered: 'bg-success-bg text-success',
  Cancelled: 'bg-sand text-brown-soft',
  Returned: 'bg-sand text-brown-soft',
};

/** Order status label. Small on mobile cards, a little larger in the table. */
export function StatusPill({
  status,
  className,
}: {
  status: FulfillmentStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-block self-start px-2 py-[3px] text-[11px] tracking-[0.08em] whitespace-nowrap md:px-2.5 md:py-1 md:text-xs',
        TONES[status],
        className,
      )}
    >
      {status}
    </span>
  );
}
