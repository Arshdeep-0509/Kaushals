import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { orderSummary } from '@/lib/account/format';
import type { Order } from '@/lib/account/types';
import { ROUTES } from '@/lib/constants';

import { accountCard } from './account-parts';
import { StatusPill } from './status-pill';

/** An order as a card (mobile lists): photo of the first piece, status, number, summary. */
export function OrderCard({ order }: { order: Order }) {
  const image = order.lines[0]?.image;
  return (
    <Link
      href={ROUTES.order(order.id)}
      className={`${accountCard} flex items-center gap-3.5 p-3.5 text-brown transition-colors duration-(--duration-fast) ease-luxe hover:border-line`}
    >
      <div className="w-16 shrink-0">
        {image ? (
          <ImagePlaceholder
            ratio="64/84"
            image={image}
            sizes="64px"
            label="3:4"
            decorative
            className="[&_span]:text-[9px] [&_svg]:hidden"
          />
        ) : (
          <ImagePlaceholder
            ratio="64/84"
            label="3:4"
            decorative
            className="[&_span]:text-[9px] [&_svg]:hidden"
          />
        )}
      </div>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <StatusPill status={order.fulfillmentStatus} />
        <span className="text-[15px] font-medium">Order #{order.number}</span>
        <span className="text-[13px] text-brown-soft">{orderSummary(order)}</span>
      </span>
      <ChevronRight className="size-[18px] shrink-0" strokeWidth={1.4} aria-hidden />
    </Link>
  );
}
