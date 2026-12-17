'use server';

import { ORDER_FILTERS, type OrderFilter, type OrdersPage } from '@/lib/account/types';
import { getOrders } from '@/lib/data';

/**
 * Orders for "Load more orders" and the mobile filter pills. getOrders checks the session;
 * null means signed out or bad input.
 */
export async function loadOrders(filter: OrderFilter, after?: string): Promise<OrdersPage | null> {
  if (!ORDER_FILTERS.some((f) => f.value === filter)) return null;
  if (after !== undefined && (typeof after !== 'string' || after.length > 200)) return null;
  return getOrders({ filter, after });
}
