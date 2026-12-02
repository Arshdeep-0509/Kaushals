import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mockProvider } from './index';
import { mockProducts } from './products';

/*
 * The cart server actions against the mock catalogue, with an in-memory cookie jar standing
 * in for next/headers. Each test starts with an empty jar (a new shopper).
 */

const jar = new Map<string, string>();

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
  }),
}));
vi.mock('@/lib/data', () => ({ getVariants: (ids: string[]) => mockProvider.getVariants(ids) }));

const actions = await import('@/app/actions/cart');

const product = mockProducts.find((p) => p.handle === 'kurti-green-linen-04')!; // ₹3,295, MRP ₹3,995
const inStock = product.variants.find((v) => v.available && v.quantityAvailable >= 3)!;
const soldOut = product.variants.find((v) => !v.available)!;

beforeEach(() => jar.clear());

describe('cart actions', () => {
  it('adds a line priced from the catalogue and persists it in the cookie', async () => {
    const result = await actions.addToCart(inStock.id, 2);
    expect(result.ok).toBe(true);
    expect(result.cart.totalQuantity).toBe(2);
    expect(result.cart.cost.subtotal.amount).toBe(3295 * 2);
    expect(result.cart.cost.compareAtSubtotal.amount).toBe(3995 * 2);
    expect(jar.get('kaushals_cart_count')).toBe('2');

    // A later request reads the same cart back.
    const again = await actions.getCart();
    expect(again.lines.map((l) => [l.merchandise.variantId, l.quantity])).toEqual([
      [inStock.id, 2],
    ]);
  });

  it('never trusts the cookie for prices', async () => {
    await actions.addToCart(inStock.id, 1);
    const stored = JSON.parse(jar.get('kaushals_cart')!);
    // The cookie only holds ids and quantities; tampering with it cannot set a price.
    expect(Object.keys(stored.lines[0])).toEqual(['variantId', 'quantity']);
    jar.set(
      'kaushals_cart',
      JSON.stringify({ ...stored, lines: [{ ...stored.lines[0], price: 1 }] }),
    );
    expect((await actions.getCart()).cost.subtotal.amount).toBe(3295);
  });

  it('clamps to stock and to 10, and refuses sold-out sizes', async () => {
    const result = await actions.addToCart(inStock.id, 50);
    expect(result.ok).toBe(false);
    expect(result.cart.lines[0]!.quantity).toBe(Math.min(10, inStock.quantityAvailable));

    const refused = await actions.addToCart(soldOut.id, 1);
    expect(refused).toMatchObject({ ok: false, error: 'This size is sold out.' });
  });

  it('updates and removes lines', async () => {
    const { cart } = await actions.addToCart(inStock.id, 1);
    const id = cart.lines[0]!.id;
    expect((await actions.updateLine(id, 3)).cart.totalQuantity).toBe(3);
    expect((await actions.updateLine(id, 0)).cart.lines).toEqual([]);
    await actions.addToCart(inStock.id, 1);
    expect((await actions.removeLine(id)).cart.totalQuantity).toBe(0);
    expect(jar.get('kaushals_cart_count')).toBe('0');
  });

  it('applies, rejects and removes discount codes', async () => {
    await actions.addToCart(inStock.id, 1); // ₹3,295

    const welcome = await actions.applyDiscountCode('welcome10');
    expect(welcome.ok).toBe(true);
    expect(welcome.cart.cost.discountTotal.amount).toBe(330);
    expect((await actions.getCart()).cost.total.amount).toBe(3295 - 330); // persisted

    const festive = await actions.applyDiscountCode('FESTIVE500');
    expect(festive.ok).toBe(false); // ₹3,295 is not over ₹4,999
    expect(festive.cart.discountCodes).toContainEqual({ code: 'FESTIVE500', applicable: false });

    expect((await actions.applyDiscountCode('BOGUS')).ok).toBe(false);

    const removed = await actions.removeDiscountCode('WELCOME10');
    expect(removed.cart.discountCodes.map((d) => d.code)).toEqual(['FESTIVE500']);
    expect(removed.cart.cost.discountTotal.amount).toBe(0);
  });

  it('saves the note, capped at 500 characters', async () => {
    const result = await actions.updateNote('x'.repeat(600));
    expect(result.cart.note).toHaveLength(500);
  });

  it('starts over when the cookie is junk', async () => {
    jar.set('kaushals_cart', '{not json');
    expect((await actions.getCart()).lines).toEqual([]);
  });
});
