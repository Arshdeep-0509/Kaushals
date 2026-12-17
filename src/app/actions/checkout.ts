'use server';

import { getSession } from '@/lib/auth/server';
import { saveOrder } from '@/lib/cart/order';
import { clearStoredCart, priceCart, readStoredCart } from '@/lib/cart/server';
import type { MockOrder } from '@/lib/cart/types';
import { env } from '@/lib/env';
import { checkoutSchema } from '@/lib/schemas';

export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const MAX_STORED_LINES = 10;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Checkout PREVIEW only (USE_MOCK_DATA): validates the form with zod, reprices the cart on
 * the server, stores a mock order in a cookie and empties the bag. In production Shopify's
 * checkout takes payment and creates the order; this action refuses to run.
 */
export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  if (!env.USE_MOCK_DATA) return { ok: false, error: 'Checkout happens on Shopify.' };

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: 'Please check the highlighted fields.', fieldErrors };
  }
  const data = parsed.data;

  const { cart } = await priceCart(await readStoredCart());
  if (cart.lines.length === 0) return { ok: false, error: 'Your bag is empty.' };
  if (cart.lines.some((l) => !l.merchandise.available)) {
    return { ok: false, error: 'A piece in your bag has sold out. Please review your bag.' };
  }

  const session = await getSession();
  const isEmail = EMAIL.test(data.contact);
  const order: MockOrder = {
    id: crypto.randomUUID(),
    number: 1000 + Math.floor(Math.random() * 9000),
    createdAt: new Date().toISOString(),
    ...(session && { customerId: session.customerId }),
    email: isEmail ? data.contact : null,
    phone: data.phone,
    firstName: data.firstName,
    lines: cart.lines.slice(0, MAX_STORED_LINES).map((l) => ({
      title: l.merchandise.title,
      productHandle: l.merchandise.productHandle,
      colour: l.merchandise.colour,
      size: l.merchandise.size,
      quantity: l.quantity,
      price: l.merchandise.price,
    })),
    moreLines: Math.max(0, cart.lines.length - MAX_STORED_LINES),
    cost: cart.cost,
    address: {
      name: [data.firstName, data.lastName].filter(Boolean).join(' '),
      address1: data.address1,
      address2: data.address2,
      city: data.city,
      state: data.state,
      pin: data.pin,
      country: 'India',
    },
    payment: data.payment,
  };

  await saveOrder(order);
  await clearStoredCart();
  return { ok: true, orderId: order.id };
}
