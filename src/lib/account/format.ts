import { formatINR } from '@/lib/utils';

import type { FulfillmentStatus, Order, OrderFilter } from './types';

/* Display helpers for orders. Client-safe. */

/** One time zone for server and browser, so both render the same day. */
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});

/** "17 Dec 2026" (India time). "Sept" becomes "Sep", like every other month. */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso)).replace('Sept', 'Sep');

export const itemsLabel = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`;

/** "17 Dec 2026 · 2 items · ₹ 8,490" */
export const orderSummary = (order: Order) =>
  [formatDate(order.processedAt), itemsLabel(order.itemCount), formatINR(order.total.amount)].join(
    ' · ',
  );

const IN_PROGRESS: FulfillmentStatus[] = ['Processing', 'Packed', 'Shipped'];

/** Cancelled orders only show under "All". */
export function matchesFilter(status: FulfillmentStatus, filter: OrderFilter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'in-progress':
      return IN_PROGRESS.includes(status);
    case 'delivered':
      return status === 'Delivered';
    case 'returns':
      return status === 'Returned';
  }
}
