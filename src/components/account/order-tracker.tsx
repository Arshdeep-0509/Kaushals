import { CircleX, RotateCcw } from 'lucide-react';

import { formatDay, formatDayTime } from '@/lib/account/format';
import type { Order } from '@/lib/account/types';
import { cn, formatINR } from '@/lib/utils';

import { accountCard } from './account-parts';

const STEPS = ['Placed', 'Packed', 'Shipped', 'Delivered'] as const;

const timeOf = (order: Order, status: Order['timeline'][number]['status']) =>
  order.timeline.find((event) => event.status === status)?.at;

/** Cancelled and returned orders: one line about what happened instead of the steps. */
function EndedBanner({ order }: { order: Order }) {
  const cancelled = order.fulfillmentStatus === 'Cancelled';
  const at = timeOf(order, order.fulfillmentStatus);
  const Icon = cancelled ? CircleX : RotateCcw;
  return (
    <section
      aria-label="Order status"
      className={cn(accountCard, 'flex items-start gap-3.5 p-[18px] text-brown md:p-6 lg:p-8')}
    >
      <Icon className="mt-0.5 size-5 shrink-0 text-brown-soft" strokeWidth={1.4} aria-hidden />
      <div className="flex flex-col gap-1">
        <p className="text-[15px] font-medium">
          This order was {cancelled ? 'cancelled' : 'returned'}
          {at ? ` on ${formatDay(at)}` : ''}
        </p>
        {order.financialStatus === 'Refunded' ? (
          <p className="text-sm text-brown-soft">
            {formatINR(order.total.amount)} has been refunded to your original payment method.
          </p>
        ) : null}
      </div>
    </section>
  );
}

/**
 * Delivery progress. md+: four steps across, joined by a line filled up to the current one.
 * Mobile: the same list as a vertical timeline. Then who is delivering, and a tracking link
 * (a full-width button on mobile).
 */
export function OrderTracker({ order }: { order: Order }) {
  if (order.fulfillmentStatus === 'Cancelled' || order.fulfillmentStatus === 'Returned') {
    return <EndedBanner order={order} />;
  }

  const { tracking } = order;
  const current = STEPS.findLastIndex((step) => timeOf(order, step));
  const deliveredAt = timeOf(order, 'Delivered');

  return (
    <section
      aria-label="Delivery progress"
      className={cn(
        accountCard,
        'flex flex-col p-[18px] text-brown md:gap-[18px] md:p-6 lg:gap-[22px] lg:p-8',
      )}
    >
      <ol className="flex flex-col md:grid md:grid-cols-4 md:text-center">
        {STEPS.map((step, index) => {
          const at = timeOf(order, step);
          const done = index <= current;
          const last = index === STEPS.length - 1;
          return (
            <li
              key={step}
              aria-current={index === current ? 'step' : undefined}
              className="relative flex min-h-13 gap-3.5 md:min-h-0 md:flex-col md:items-center md:gap-2"
            >
              {/* To the next step: down on mobile, across from md. */}
              {last ? null : (
                <span
                  aria-hidden
                  className={cn(
                    'absolute top-[18px] bottom-0 left-2 w-0.5 md:top-[11px] md:bottom-auto md:left-1/2 md:h-0.5 md:w-full lg:top-[13px]',
                    index < current ? 'bg-brown' : 'bg-gold-soft',
                  )}
                />
              )}
              <span
                aria-hidden
                className={cn(
                  'relative size-[18px] shrink-0 rounded-full border-2 md:size-6 lg:size-7',
                  done ? 'border-brown bg-brown' : 'border-line bg-white',
                )}
              />
              <span className="flex flex-col gap-0.5 pb-3 md:gap-1 md:px-1 md:pb-0">
                <span
                  className={cn(
                    'text-[15px] leading-tight md:text-sm lg:text-[15px]',
                    index === current && 'font-medium',
                  )}
                >
                  {step}
                  <span className="sr-only">{done ? ', done' : ', not yet'}</span>
                </span>
                <span className="text-xs text-brown-soft lg:text-[13px]">
                  {at
                    ? formatDayTime(at)
                    : step === 'Delivered' && tracking
                      ? `Expected ${formatDay(tracking.expectedBy)}`
                      : 'Expected soon'}
                </span>
              </span>
            </li>
          );
        })}
      </ol>

      {tracking ? (
        <div className="flex flex-col gap-2.5 border-t border-sand pt-3.5 text-sm md:flex-row md:items-center md:justify-between md:gap-3 md:pt-3 lg:text-[15px]">
          <p>
            {deliveredAt ? 'Delivered on ' : 'Expected by '}
            <strong className="font-medium">
              {formatDay(deliveredAt ?? tracking.expectedBy)}
            </strong>{' '}
            · {tracking.courier} · AWB {tracking.awb}
          </p>
          <a
            href={tracking.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              'font-medium max-md:grid max-md:h-12 max-md:place-items-center max-md:bg-brown max-md:text-[13px] max-md:tracking-[0.18em] max-md:text-ivory max-md:uppercase',
              'md:inline-flex md:min-h-11 md:items-center md:underline md:underline-offset-4 md:hover:text-ink',
            )}
          >
            <span>
              Track shipment<span className="sr-only"> (opens in a new tab)</span>
            </span>
          </a>
        </div>
      ) : null}
    </section>
  );
}
