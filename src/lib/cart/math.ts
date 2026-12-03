import { FREE_SHIPPING_THRESHOLD } from '@/lib/constants';
import type { Money } from '@/lib/types';

import type { Cart, CartCost, CartDiscountCode, CartLine } from './types';

/*
 * Pure cart maths, shared by the server (the source of truth) and the client (optimistic
 * updates). Amounts are whole rupees.
 */

/** Hard cap per line, whatever the stock. */
export const MAX_LINE_QUANTITY = 10;

const inr = (amount: number): Money => ({
  amount: Math.max(0, Math.round(amount)),
  currencyCode: 'INR',
});

/** 1..min(10, available); 0 when nothing is available. */
export function clampQuantity(quantity: number, quantityAvailable: number): number {
  const cap = Math.min(MAX_LINE_QUANTITY, Math.max(0, quantityAvailable));
  if (cap === 0) return 0;
  return Math.min(cap, Math.max(1, Math.round(quantity)));
}

type DiscountRule = {
  code: string;
  /** Rupees off for this subtotal; 0 when the rule's conditions are not met. */
  amount: (subtotal: number) => number;
};

/** Mock discount codes. Shopify evaluates real ones; keep this list small and obvious. */
export const DISCOUNT_RULES: DiscountRule[] = [
  { code: 'WELCOME10', amount: (subtotal) => Math.round(subtotal * 0.1) },
  { code: 'FESTIVE500', amount: (subtotal) => (subtotal > 4999 ? 500 : 0) },
];

export const normaliseCode = (code: string) => code.trim().toUpperCase();

function ruleFor(code: string) {
  return DISCOUNT_RULES.find((rule) => rule.code === normaliseCode(code));
}

/** Each code with whether it applies to this subtotal. */
export function evaluateCodes(codes: string[], subtotal: number): CartDiscountCode[] {
  return codes.map((code) => {
    const rule = ruleFor(code);
    return { code: normaliseCode(code), applicable: !!rule && rule.amount(subtotal) > 0 };
  });
}

/** Subtotal, compare-at subtotal, discount (never more than the subtotal) and total. */
export function computeCost(lines: CartLine[], codes: string[]): CartCost {
  const subtotal = lines.reduce((sum, l) => sum + l.merchandise.price.amount * l.quantity, 0);
  const compareAt = lines.reduce(
    (sum, l) => sum + (l.merchandise.compareAtPrice ?? l.merchandise.price).amount * l.quantity,
    0,
  );
  const discount = Math.min(
    subtotal,
    codes.reduce((sum, code) => sum + (ruleFor(code)?.amount(subtotal) ?? 0), 0),
  );
  return {
    subtotal: inr(subtotal),
    total: inr(subtotal - discount),
    discountTotal: inr(discount),
    compareAtSubtotal: inr(compareAt),
  };
}

/** Rebuilds the derived fields (quantity, cost, code applicability) after lines change. */
export function withTotals(cart: Cart, codes = cart.discountCodes.map((d) => d.code)): Cart {
  const cost = computeCost(cart.lines, codes);
  return {
    ...cart,
    totalQuantity: cart.lines.reduce((sum, l) => sum + l.quantity, 0),
    cost,
    discountCodes: evaluateCodes(codes, cost.subtotal.amount),
  };
}

/** Rupees still needed for free shipping (0 once unlocked). Based on the subtotal. */
export function remainingForFreeShipping(
  cart: Pick<Cart, 'cost'>,
  threshold = FREE_SHIPPING_THRESHOLD,
): number {
  return Math.max(0, threshold - cart.cost.subtotal.amount);
}

export function emptyCart(id = 'mock-cart'): Cart {
  return withTotals({
    id,
    checkoutUrl: '/checkout',
    totalQuantity: 0,
    lines: [],
    cost: computeCost([], []),
    discountCodes: [],
    note: '',
  });
}

/** Placeholder GST share of a tax-inclusive total (12% slab). Shopify computes real tax. */
export const includedTax = (total: number) => Math.round((total * 12) / 112);
