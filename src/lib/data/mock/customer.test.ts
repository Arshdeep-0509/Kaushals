import { describe, expect, it } from 'vitest';

import { formatDate, matchesFilter, orderSummary } from '@/lib/account/format';
import { ORDER_FILTERS } from '@/lib/account/types';
import { mockCustomer } from '@/lib/auth/customer';
import type { MockOrder } from '@/lib/cart/types';

import { getMockCustomer, mockOrdersFor } from './customer';
import { mockProvider } from './index';

const NOW = Date.UTC(2026, 11, 17, 10);
const context = (email: string, lastOrder: MockOrder | null = null) => ({
  session: mockCustomer(email),
  lastOrder,
});
const rupees = (amount: number) => ({ amount, currencyCode: 'INR' as const });

const placed = (extra: Partial<MockOrder>): MockOrder => ({
  id: 'preview-order',
  number: 4321,
  createdAt: new Date(NOW).toISOString(),
  email: 'ananya@example.com',
  phone: '9876543210',
  firstName: 'Ananya',
  lines: [
    {
      title: '[Product name]',
      productHandle: 'kurti-green-linen-04',
      colour: 'Green',
      size: 'S',
      quantity: 2,
      price: rupees(3295),
    },
  ],
  moreLines: 0,
  cost: {
    subtotal: rupees(6590),
    total: rupees(6590),
    discountTotal: rupees(0),
    compareAtSubtotal: rupees(6590),
  },
  address: {
    name: 'Ananya Rao',
    address1: '12 MG Road',
    address2: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pin: '560001',
    country: 'India',
  },
  payment: 'cod',
  ...extra,
});

describe('mock orders', () => {
  it('has one order per status, newest first, with totals that add up', () => {
    const orders = mockOrdersFor(context('ananya@example.com'), NOW);
    expect(orders.map((o) => o.fulfillmentStatus).sort()).toEqual([
      'Cancelled',
      'Delivered',
      'Packed',
      'Processing',
      'Returned',
      'Shipped',
    ]);
    const dates = orders.map((o) => o.processedAt);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const order of orders) {
      const lines = order.lines.reduce((sum, l) => sum + l.price.amount * l.quantity, 0);
      expect(order.lines.length).toBeGreaterThan(0);
      expect(order.lines.every((l) => l.variantId && l.price.amount > 0)).toBe(true);
      expect(order.subtotal.amount).toBe(lines);
      expect(order.total.amount).toBe(lines - order.discount.amount + order.shipping.amount);
      expect(order.timeline[0]?.status).toBe('Placed');
      expect(order.timeline.every((t) => Date.parse(t.at) < NOW)).toBe(true);
    }
  });

  it('adds the checkout preview order for its own customer only', () => {
    const first = (email: string, order: MockOrder) =>
      mockOrdersFor(context(email, order), NOW)[0]?.number;
    // Guest checkout: matched by email.
    expect(first('ananya@example.com', placed({}))).toBe(4321);
    expect(first('someone@example.com', placed({}))).toBe(1048);
    // Signed in: matched by customer, whatever contact was typed.
    const { customerId } = mockCustomer('riya@example.com');
    const own = placed({ customerId, email: null });
    expect(first('riya@example.com', own)).toBe(4321);
    expect(first('ananya@example.com', placed({ customerId }))).toBe(1048);
  });

  it('pages by 10 and filters before paging', async () => {
    const many = context('many@example.com');
    const one = await mockProvider.getOrders(many, {});
    const two = await mockProvider.getOrders(many, { after: one.pageInfo.endCursor! });
    const three = await mockProvider.getOrders(many, { after: two.pageInfo.endCursor! });
    expect([one, two, three].map((p) => p.orders.length)).toEqual([10, 10, 4]);
    expect(three.pageInfo.hasNextPage).toBe(false);
    const ids = [one, two, three].flatMap((p) => p.orders.map((o) => o.id));
    expect(new Set(ids).size).toBe(24);

    for (const { value } of ORDER_FILTERS) {
      const page = await mockProvider.getOrders(context('ananya@example.com'), { filter: value });
      expect(page.orders.every((o) => matchesFilter(o.fulfillmentStatus, value))).toBe(true);
      expect(page.orders.length).toBe(
        { all: 6, 'in-progress': 3, delivered: 1, returns: 1 }[value],
      );
    }
  });

  it('finds an order only for its owner; new customers have none', async () => {
    const own = context('ananya@example.com', placed({}));
    expect((await mockProvider.getOrder(own, 'preview-order'))?.number).toBe(4321);
    expect(await mockProvider.getOrder(own, 'nope')).toBeNull();
    const other = context('someone@example.com', placed({}));
    expect(await mockProvider.getOrder(other, 'preview-order')).toBeNull();

    const fresh = context('new.shopper@example.com');
    expect((await mockProvider.getOrders(fresh, {})).orders).toEqual([]);
    expect(getMockCustomer(fresh.session)).toMatchObject({ addresses: [], defaultAddressId: null });
    // "Newton" is a name, not a new customer.
    expect(mockOrdersFor(context('newton@example.com'), NOW)).toHaveLength(6);
  });
});

describe('account changes', () => {
  const input = {
    firstName: 'Meera',
    lastName: 'Iyer',
    phone: '9876543210',
    zip: '600001',
    address1: '7 Beach Road',
    address2: '',
    landmark: '',
    city: 'Chennai',
    state: 'Tamil Nadu',
  };

  it('adds, edits, sets default and deletes an address, for that customer only', async () => {
    const meera = context('meera.changes@example.com');
    const added = await mockProvider.createAddress(meera, input, false);
    expect(added.addresses).toHaveLength(3);
    expect(added.defaultAddressId).toBe('address-home');
    const { id } = added.addresses[2]!;

    const edited = await mockProvider.updateAddress(meera, id, { ...input, city: 'Madurai' }, true);
    expect(edited).toMatchObject({ defaultAddressId: id });
    expect(edited?.addresses[2]).toMatchObject({ id, city: 'Madurai', country: 'India' });

    // Deleting the default promotes the first one left.
    const deleted = await mockProvider.deleteAddress(meera, id);
    expect(deleted?.defaultAddressId).toBe('address-home');
    expect(await mockProvider.deleteAddress(meera, id)).toBeNull();
    expect(await mockProvider.setDefaultAddress(meera, id)).toBeNull();
    expect(await mockProvider.updateAddress(meera, id, input, false)).toBeNull();

    const other = await mockProvider.getCustomer(context('other.changes@example.com'));
    expect(other?.addresses).toHaveLength(2);
  });

  it('makes the first address the default', async () => {
    const fresh = context('new.changes@example.com');
    const customer = await mockProvider.createAddress(fresh, input, false);
    expect(customer.defaultAddressId).toBe(customer.addresses[0]!.id);
  });

  it('updates only the given details', async () => {
    const riya = context('riya.changes@example.com');
    await mockProvider.updateCustomer(riya, { whatsappUpdates: true });
    const customer = await mockProvider.updateCustomer(riya, { firstName: 'Riyaa' });
    expect(customer).toMatchObject({
      firstName: 'Riyaa',
      lastName: 'Sharma',
      whatsappUpdates: true,
      acceptsMarketing: false,
    });
  });
});

describe('order formatting', () => {
  it('uses the day in India', () => {
    expect(formatDate('2026-12-17T20:00:00.000Z')).toBe('18 Dec 2026');
    expect(formatDate('2026-09-01T06:00:00.000Z')).toBe('01 Sep 2026');
  });

  it('summarises date, pieces and total', () => {
    const [order] = mockOrdersFor(context('ananya@example.com', placed({})), NOW);
    expect(orderSummary(order!)).toMatch(/^17 Dec 2026 · 2 items · ₹.6,590$/);
  });
});
