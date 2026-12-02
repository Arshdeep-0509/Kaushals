import { describe, expect, it } from 'vitest';

import {
  clampQuantity,
  computeCost,
  emptyCart,
  evaluateCodes,
  remainingForFreeShipping,
  withTotals,
} from './math';
import type { CartLine } from './types';

const inr = (amount: number) => ({ amount, currencyCode: 'INR' as const });

function line(
  id: string,
  price: number,
  quantity: number,
  compareAt?: number,
  stock = 10,
): CartLine {
  return {
    id,
    quantity,
    merchandise: {
      variantId: id,
      productHandle: id,
      title: '[Product name]',
      productType: 'Kurti',
      colour: 'Ivory',
      size: 'M',
      image: null,
      price: inr(price),
      compareAtPrice: compareAt ? inr(compareAt) : null,
      quantityAvailable: stock,
      available: true,
      sizeOptions: [],
    },
  };
}

describe('cart maths', () => {
  it('sums the subtotal and the compare-at subtotal', () => {
    const cost = computeCost([line('a', 1495, 2), line('b', 3295, 1, 3995)], []);
    expect(cost.subtotal.amount).toBe(1495 * 2 + 3295);
    expect(cost.compareAtSubtotal.amount).toBe(1495 * 2 + 3995);
    expect(cost.discountTotal.amount).toBe(0);
    expect(cost.total.amount).toBe(cost.subtotal.amount);
  });

  it('WELCOME10 takes 10% off, rounded to the rupee', () => {
    const cost = computeCost([line('a', 2495, 1)], ['welcome10']);
    expect(cost.discountTotal.amount).toBe(250);
    expect(cost.total.amount).toBe(2245);
  });

  it('FESTIVE500 needs a subtotal over ₹4,999', () => {
    expect(computeCost([line('a', 4999, 1)], ['FESTIVE500']).discountTotal.amount).toBe(0);
    const over = computeCost([line('a', 5000, 1)], ['FESTIVE500']);
    expect(over.discountTotal.amount).toBe(500);
    expect(over.total.amount).toBe(4500);
    expect(evaluateCodes(['FESTIVE500'], 4999)).toEqual([
      { code: 'FESTIVE500', applicable: false },
    ]);
    expect(evaluateCodes([' festive500 '], 5000)).toEqual([
      { code: 'FESTIVE500', applicable: true },
    ]);
  });

  it('unknown codes do nothing; discounts never exceed the subtotal', () => {
    expect(computeCost([line('a', 1000, 1)], ['NOPE']).discountTotal.amount).toBe(0);
    expect(evaluateCodes(['NOPE'], 1000)).toEqual([{ code: 'NOPE', applicable: false }]);
    const stacked = computeCost([line('a', 5000, 1)], ['WELCOME10', 'FESTIVE500']);
    expect(stacked.discountTotal.amount).toBe(1000);
    expect(stacked.total.amount).toBeGreaterThanOrEqual(0);
  });

  it('clamps quantities to stock and to 10', () => {
    expect(clampQuantity(3, 2)).toBe(2);
    expect(clampQuantity(25, 50)).toBe(10);
    expect(clampQuantity(0, 5)).toBe(1);
    expect(clampQuantity(2, 0)).toBe(0);
  });

  it('free-shipping remainder', () => {
    const cart = withTotals({ ...emptyCart(), lines: [line('a', 1995, 1)] });
    expect(remainingForFreeShipping(cart, 2999)).toBe(1004);
    const over = withTotals({ ...emptyCart(), lines: [line('a', 1995, 2)] });
    expect(remainingForFreeShipping(over, 2999)).toBe(0);
    expect(remainingForFreeShipping(emptyCart(), 2999)).toBe(2999);
  });

  it('withTotals derives quantity, cost and code applicability', () => {
    const cart = withTotals({ ...emptyCart(), lines: [line('a', 2500, 2)] }, ['FESTIVE500']);
    expect(cart.totalQuantity).toBe(2);
    expect(cart.cost.total.amount).toBe(4500);
    expect(cart.discountCodes).toEqual([{ code: 'FESTIVE500', applicable: true }]);
  });
});
