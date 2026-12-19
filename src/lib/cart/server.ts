import 'server-only';

import { cookies } from 'next/headers';
import * as z from 'zod/mini';

import { getSession } from '@/lib/auth/server';
import { getVariants } from '@/lib/data';
import { ROUTES } from '@/lib/constants';

import { clampQuantity, MAX_LINE_QUANTITY, normaliseCode, withTotals } from './math';
import type { Cart, CartLine } from './types';

/*
 * Mock cart repository. The cookie holds only what the shopper chose (variant ids,
 * quantities, codes, note); every read reprices from the catalogue, so a tampered cookie
 * can change what is in the bag but never what it costs. Shopify replaces this with a
 * cart id cookie and the Storefront Cart API (see docs/ARCHITECTURE.md, "Cart").
 */

export const CART_COOKIE = 'kaushals_cart';
/** Readable by the browser: lets badges show the count before the cart is fetched. */
export const CART_COUNT_COOKIE = 'kaushals_cart_count';

const MAX_LINES = 50;
const MAX_CODES = 5;

const storedSchema = z.object({
  id: z.string().check(z.maxLength(64)),
  lines: z
    .array(
      z.object({
        variantId: z.string().check(z.maxLength(200)),
        quantity: z.number().check(z.int(), z.minimum(1), z.maximum(MAX_LINE_QUANTITY)),
      }),
    )
    .check(z.maxLength(MAX_LINES)),
  codes: z.array(z.string().check(z.maxLength(40))).check(z.maxLength(MAX_CODES)),
  note: z.string().check(z.maxLength(500)),
});

export type StoredCart = z.infer<typeof storedSchema>;

/** A cart nobody has saved yet. Its id is assigned on the first write (in a server action):
 * a random id here would run during prerendering, where Next forbids unstable values. */
const newStored = (): StoredCart => ({
  id: '',
  lines: [],
  codes: [],
  note: '',
});

/** The shopper's stored choices, or a fresh cart when the cookie is missing or invalid. */
export async function readStoredCart(): Promise<StoredCart> {
  const raw = (await cookies()).get(CART_COOKIE)?.value;
  if (!raw) return newStored();
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : newStored();
  } catch {
    return newStored();
  }
}

export const lineIdFor = (variantId: string) => `line:${variantId}`;

/**
 * Prices the stored choices from the catalogue. Unknown variants drop out; quantities are
 * clamped to stock and 10. A variant that sold out after it was added stays, marked
 * unavailable (the bag asks the shopper to remove it before checkout).
 * Returns the cart and the cleaned stored state.
 */
export async function priceCart(stored: StoredCart): Promise<{ cart: Cart; stored: StoredCart }> {
  const found = await getVariants(stored.lines.map((l) => l.variantId));
  const byId = new Map(found.map((f) => [f.variant.id, f]));

  const lines: CartLine[] = [];
  const kept: StoredCart['lines'] = [];
  for (const line of stored.lines) {
    const hit = byId.get(line.variantId);
    if (!hit) continue;
    const available = hit.variant.available && hit.variant.quantityAvailable > 0;
    const quantity = available
      ? clampQuantity(line.quantity, hit.variant.quantityAvailable)
      : line.quantity;
    kept.push({ variantId: line.variantId, quantity });
    lines.push({
      id: lineIdFor(line.variantId),
      quantity,
      merchandise: {
        variantId: hit.variant.id,
        productHandle: hit.product.handle,
        title: hit.product.title,
        productType: hit.product.productType,
        colour: hit.variant.colour,
        size: hit.variant.size,
        image: hit.variant.image ?? null,
        price: hit.variant.price,
        compareAtPrice: hit.variant.compareAtPrice,
        quantityAvailable: hit.variant.quantityAvailable,
        available,
        sizeOptions: hit.sizes,
      },
    });
  }

  // Signed in: the cart carries the customer's email, so checkout can prefill it. Read from
  // the session each time, so it is right the moment someone signs in or out.
  // Shopify: cartBuyerIdentityUpdate(buyerIdentity: { customerAccessToken }) at sign-in.
  const session = await getSession();

  const codes = stored.codes.map(normaliseCode);
  const cart = withTotals(
    {
      id: stored.id,
      checkoutUrl: ROUTES.checkout,
      totalQuantity: 0,
      lines,
      cost: {
        subtotal: { amount: 0, currencyCode: 'INR' },
        total: { amount: 0, currencyCode: 'INR' },
        discountTotal: { amount: 0, currencyCode: 'INR' },
        compareAtSubtotal: { amount: 0, currencyCode: 'INR' },
      },
      discountCodes: [],
      note: stored.note,
      ...(session && { buyerIdentity: { email: session.email } }),
    },
    codes,
  );
  return { cart, stored: { ...stored, lines: kept, codes } };
}

/** Saves the choices (30 days) and the readable item count. */
export async function writeStoredCart(stored: StoredCart, cart: Cart): Promise<void> {
  const jar = await cookies();
  if (!stored.id) stored = { ...stored, id: `mock-${crypto.randomUUID()}` };
  const options = {
    path: '/',
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
  };
  jar.set(CART_COOKIE, JSON.stringify(stored), { ...options, httpOnly: true });
  jar.set(CART_COUNT_COOKIE, String(cart.totalQuantity), { ...options, httpOnly: false });
}

/** Variant stock and existence, for add-to-cart checks. */
export async function lookupVariant(variantId: string) {
  const [hit] = await getVariants([variantId]);
  return hit ?? null;
}

/** Empties the cart after an order (both cookies). */
export async function clearStoredCart(): Promise<void> {
  const jar = await cookies();
  jar.delete(CART_COOKIE);
  jar.delete(CART_COUNT_COOKIE);
}
