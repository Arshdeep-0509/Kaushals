'use client';

import * as React from 'react';
import Link from 'next/link';
import { LoaderCircle } from 'lucide-react';

import { loadOrders } from '@/app/actions/account';
import { Button } from '@/components/ui/button';
import { notify } from '@/components/ui/notify';
import { formatDate } from '@/lib/account/format';
import { ORDER_FILTERS, type Order, type OrderFilter, type OrdersPage } from '@/lib/account/types';
import { ROUTES } from '@/lib/constants';
import { cn, formatINR } from '@/lib/utils';

import { accountCard } from './account-parts';
import { OrderCard } from './order-card';
import { StatusPill } from './status-pill';

const th =
  'px-4 py-3.5 text-[11px] font-medium tracking-[0.18em] text-brown-soft uppercase lg:px-5 lg:py-4';
const td = 'px-4 py-2.5 lg:px-5 lg:py-3';

function OrdersTable({ orders }: { orders: Order[] }) {
  return (
    <div
      className={cn(accountCard, 'overflow-x-auto')}
      role="region"
      aria-label="Orders"
      tabIndex={0}
    >
      <table className="w-full min-w-[620px] border-collapse text-left text-sm text-brown">
        <thead>
          <tr className="border-b border-gold-soft">
            <th scope="col" className={th}>
              Order
            </th>
            <th scope="col" className={th}>
              Date
            </th>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={th}>
              Items
            </th>
            <th scope="col" className={cn(th, 'text-right')}>
              Total
            </th>
            <th scope="col" className={cn(th, 'relative')}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className="border-b border-sand last:border-b-0">
              <th scope="row" className={cn(td, 'font-medium')}>
                #{order.number}
              </th>
              <td className={cn(td, 'whitespace-nowrap')}>{formatDate(order.processedAt)}</td>
              <td className={td}>
                <StatusPill status={order.fulfillmentStatus} />
              </td>
              <td className={td}>{order.itemCount}</td>
              <td className={cn(td, 'text-right whitespace-nowrap tabular-nums')}>
                {formatINR(order.total.amount)}
              </td>
              <td className={cn(td, 'text-right')}>
                <Link
                  href={ROUTES.order(order.id)}
                  aria-label={`View order #${order.number}`}
                  className="inline-flex min-h-11 items-center text-xs font-medium tracking-[0.16em] uppercase underline underline-offset-4 hover:text-ink"
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LoadMore({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      aria-disabled={loading || undefined}
      className="mt-5 h-[50px] w-full px-9 md:mx-auto md:flex md:w-auto"
    >
      {loading ? (
        <LoaderCircle
          className="size-[18px] motion-safe:animate-spin"
          strokeWidth={1.4}
          aria-hidden
        />
      ) : null}
      {loading ? 'Loading…' : 'Load more orders'}
    </Button>
  );
}

/**
 * Order history, 10 at a time. md+: a table of every order. Mobile: cards with filter pills;
 * each filter is its own server query (so paging stays right) and is kept once loaded.
 */
export function OrdersList({ initial }: { initial: OrdersPage }) {
  const [pages, setPages] = React.useState<Partial<Record<OrderFilter, OrdersPage>>>({
    all: initial,
  });
  const [filter, setFilter] = React.useState<OrderFilter>('all');
  const [loading, setLoading] = React.useState(false);
  const listRef = React.useRef<HTMLDivElement>(null);

  const load = async (wanted: OrderFilter, after?: string) => {
    if (loading) return;
    setLoading(true);
    const next = await loadOrders(wanted, after).catch(() => null);
    setLoading(false);
    if (!next) {
      notify('Could not load your orders', { description: 'Please try again.' });
      return;
    }
    setPages((current) => ({
      ...current,
      [wanted]: {
        orders: after ? [...(current[wanted]?.orders ?? []), ...next.orders] : next.orders,
        pageInfo: next.pageInfo,
      },
    }));
    // The button has gone with the last page: keep the keyboard in the list.
    if (after && !next.pageInfo.hasNextPage) listRef.current?.focus({ preventScroll: true });
  };
  const more = (wanted: OrderFilter) => {
    const cursor = pages[wanted]?.pageInfo.endCursor;
    if (cursor) void load(wanted, cursor);
  };
  const choose = (wanted: OrderFilter) => {
    setFilter(wanted);
    if (!pages[wanted]) void load(wanted);
  };

  const all = pages.all ?? initial;
  const shown = pages[filter];

  return (
    <div ref={listRef} tabIndex={-1} className="outline-none">
      <div className="hidden md:block">
        <OrdersTable orders={all.orders} />
        {all.pageInfo.hasNextPage ? (
          <LoadMore loading={loading} onClick={() => more('all')} />
        ) : null}
      </div>

      <div className="md:hidden">
        <div
          role="group"
          aria-label="Filter orders"
          className="-mx-5 scrollbar-none flex gap-2 overflow-x-auto px-5 pb-4"
        >
          {ORDER_FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === filter}
              onClick={() => choose(value)}
              className={cn(
                'relative h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm transition-colors duration-(--duration-fast) ease-luxe after:absolute after:inset-x-0 after:-inset-y-0.5',
                value === filter
                  ? 'border-brown bg-brown text-ivory'
                  : 'border-line bg-white text-brown',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div aria-busy={loading} aria-live="polite">
          {shown ? (
            shown.orders.length ? (
              <ul className="flex flex-col gap-3">
                {shown.orders.map((order) => (
                  <li key={order.id}>
                    <OrderCard order={order} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className={cn(accountCard, 'px-5 py-10 text-center text-sm text-brown-soft')}>
                No orders here yet.
              </p>
            )
          ) : (
            <p className="flex items-center justify-center gap-2 py-10 text-sm text-brown-soft">
              {loading ? (
                <>
                  <LoaderCircle
                    className="size-[18px] motion-safe:animate-spin"
                    strokeWidth={1.4}
                    aria-hidden
                  />
                  Loading…
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => choose(filter)}
                  className="min-h-11 cursor-pointer text-brown underline underline-offset-4"
                >
                  Try again
                </button>
              )}
            </p>
          )}
        </div>
        {shown?.pageInfo.hasNextPage ? (
          <LoadMore loading={loading} onClick={() => more(filter)} />
        ) : null}
      </div>
    </div>
  );
}
