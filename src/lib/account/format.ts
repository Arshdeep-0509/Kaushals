import { formatINR } from '@/lib/utils';

import type { FulfillmentStatus, Order, OrderFilter } from './types';

/* Display helpers for orders. Client-safe. */

/** One time zone for server and browser, so both render the same day. */
const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});

/** "12 Mar 2026" (en-IN, India time). "Sept" becomes "Sep", like every other month. */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso)).replace('Sept', 'Sep');

const dayFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Kolkata',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Kolkata',
});

/** "17 Dec" */
export const formatDay = (iso: string) => dayFormat.format(new Date(iso)).replace('Sept', 'Sep');

/** "17 Dec, 14:05" */
export const formatDayTime = (iso: string) =>
  `${formatDay(iso)}, ${timeFormat.format(new Date(iso))}`;

export const itemsLabel = (count: number) => `${count} ${count === 1 ? 'piece' : 'pieces'}`;

/** "17 Dec 2026 · 2 pieces · ₹ 8,490" */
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
