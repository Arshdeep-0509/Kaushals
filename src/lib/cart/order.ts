import 'server-only';

import { cookies } from 'next/headers';

import type { MockOrder } from './types';

/*
 * The checkout preview's last order, kept in an httpOnly cookie so the thank-you page can
 * show it. Production orders live in Shopify (order status page, customer account).
 */

export const ORDER_COOKIE = 'kaushals_last_order';
const MAX_AGE = 60 * 60 * 24 * 7;

export async function saveOrder(order: MockOrder): Promise<void> {
  (await cookies()).set(ORDER_COOKIE, JSON.stringify(order), {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MAX_AGE,
  });
}

/** The order last placed in this browser, if any. */
export async function readLastOrder(): Promise<MockOrder | null> {
  const raw = (await cookies()).get(ORDER_COOKIE)?.value;
  if (!raw) return null;
  try {
    const order = JSON.parse(raw) as MockOrder | null;
    return order?.id ? order : null;
  } catch {
    return null;
  }
}

/** The saved order when its id matches, else null. */
export async function readOrder(id: string | undefined): Promise<MockOrder | null> {
  const order = id ? await readLastOrder() : null;
  return order && order.id === id ? order : null;
}
