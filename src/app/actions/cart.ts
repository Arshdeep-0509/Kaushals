'use server';

import { clampQuantity, DISCOUNT_RULES, normaliseCode } from '@/lib/cart/math';
import {
  lookupVariant,
  priceCart,
  readStoredCart,
  writeStoredCart,
  type StoredCart,
} from '@/lib/cart/server';
import type { Cart, CartActionResult } from '@/lib/cart/types';

/*
 * Cart server actions (mock). Each one reads the cookie, applies the change, reprices from
 * the catalogue, saves and returns the new cart. Nothing about the cart is cached, so
 * there is no cache to revalidate; the returned cart is the client's new state.
 *
 * Shopify mapping: getCart -> cart(id), addToCart -> cartCreate / cartLinesAdd,
 * updateLine -> cartLinesUpdate, removeLine -> cartLinesRemove,
 * applyDiscountCode / removeDiscountCode -> cartDiscountCodesUpdate, updateNote -> cartNoteUpdate.
 */

const MAX_NOTE = 500;

async function commit(stored: StoredCart): Promise<Cart> {
  const priced = await priceCart(stored);
  await writeStoredCart(priced.stored, priced.cart);
  return priced.cart;
}

async function current(): Promise<{ stored: StoredCart; cart: Cart }> {
  const priced = await priceCart(await readStoredCart());
  return { stored: priced.stored, cart: priced.cart };
}

const fail = (error: string, cart: Cart): CartActionResult => ({ ok: false, error, cart });
const isString = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= max;

export async function getCart(): Promise<Cart> {
  return (await current()).cart;
}

export async function addToCart(variantId: string, quantity = 1): Promise<CartActionResult> {
  const { stored, cart } = await current();
  if (!isString(variantId, 200) || !Number.isFinite(quantity)) {
    return fail('Something went wrong. Please try again.', cart);
  }
  const hit = await lookupVariant(variantId);
  if (!hit) return fail('This piece is no longer available.', cart);
  if (!hit.variant.available || hit.variant.quantityAvailable <= 0) {
    return fail('This size is sold out.', cart);
  }

  const existing = stored.lines.find((l) => l.variantId === variantId);
  const wanted = (existing?.quantity ?? 0) + Math.max(1, Math.round(quantity));
  const next = clampQuantity(wanted, hit.variant.quantityAvailable);
  const lines = existing
    ? stored.lines.map((l) => (l.variantId === variantId ? { ...l, quantity: next } : l))
    : [...stored.lines, { variantId, quantity: next }];
  const updated = await commit({ ...stored, lines });
  return next < wanted
    ? fail(`Only ${next} available in this size.`, updated)
    : { ok: true, cart: updated };
}

/**
 * Quantity change, or (with merchandiseId) a swap to another variant of the same product,
 * e.g. a different size: Shopify's cartLinesUpdate takes the same two fields.
 */
export async function updateLine(
  lineId: string,
  quantity: number,
  merchandiseId?: string,
): Promise<CartActionResult> {
  const { stored, cart } = await current();
  const line = cart.lines.find((l) => l.id === lineId);
  if (!line || !Number.isFinite(quantity)) return fail('That item is no longer in your bag.', cart);
  if (quantity <= 0) return removeLine(lineId);
  if (merchandiseId && merchandiseId !== line.merchandise.variantId) {
    return swapVariant(stored, cart, line.merchandise.variantId, merchandiseId, quantity);
  }

  const next = clampQuantity(quantity, line.merchandise.quantityAvailable);
  const lines = stored.lines.map((l) =>
    l.variantId === line.merchandise.variantId ? { ...l, quantity: next } : l,
  );
  const updated = await commit({ ...stored, lines });
  return next < Math.round(quantity)
    ? fail(`Only ${next} available in this size.`, updated)
    : { ok: true, cart: updated };
}

async function swapVariant(
  stored: StoredCart,
  cart: Cart,
  fromId: string,
  toId: string,
  quantity: number,
): Promise<CartActionResult> {
  const line = cart.lines.find((l) => l.merchandise.variantId === fromId);
  if (!line?.merchandise.sizeOptions.some((o) => o.variantId === toId)) {
    return fail('That size is not available for this piece.', cart);
  }
  const hit = await lookupVariant(toId);
  if (!hit || !hit.variant.available) return fail('That size is sold out.', cart);

  // Merge into an existing line for the new variant, else take this line's place.
  const merged = stored.lines.find((l) => l.variantId === toId);
  const next = clampQuantity((merged?.quantity ?? 0) + quantity, hit.variant.quantityAvailable);
  const lines = stored.lines.flatMap((l) => {
    if (l.variantId === toId) return [];
    if (l.variantId === fromId) return [{ variantId: toId, quantity: next }];
    return [l];
  });
  return { ok: true, cart: await commit({ ...stored, lines }) };
}

export async function removeLine(lineId: string): Promise<CartActionResult> {
  const { stored, cart } = await current();
  const line = cart.lines.find((l) => l.id === lineId);
  if (!line) return { ok: true, cart };
  const lines = stored.lines.filter((l) => l.variantId !== line.merchandise.variantId);
  return { ok: true, cart: await commit({ ...stored, lines }) };
}

export async function applyDiscountCode(code: string): Promise<CartActionResult> {
  const { stored, cart } = await current();
  if (!isString(code, 40)) return fail('Enter a discount code.', cart);
  const normalised = normaliseCode(code);
  if (!DISCOUNT_RULES.some((rule) => rule.code === normalised)) {
    return fail(`“${normalised}” is not a valid code.`, cart);
  }
  const codes = [...stored.codes.filter((c) => c !== normalised), normalised].slice(-5);
  const updated = await commit({ ...stored, codes });
  const applied = updated.discountCodes.find((d) => d.code === normalised);
  return applied?.applicable
    ? { ok: true, cart: updated }
    : fail(`“${normalised}” does not apply to this bag yet.`, updated);
}

export async function removeDiscountCode(code: string): Promise<CartActionResult> {
  const { stored } = await current();
  const normalised = typeof code === 'string' ? normaliseCode(code) : '';
  const codes = stored.codes.filter((c) => c !== normalised);
  return { ok: true, cart: await commit({ ...stored, codes }) };
}

export async function updateNote(note: string): Promise<CartActionResult> {
  const { stored, cart } = await current();
  if (typeof note !== 'string') return fail('Something went wrong. Please try again.', cart);
  return { ok: true, cart: await commit({ ...stored, note: note.slice(0, MAX_NOTE) }) };
}
