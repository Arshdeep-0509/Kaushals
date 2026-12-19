import { matchesFilter } from '@/lib/account/format';
import type {
  Address,
  AddressInput,
  Customer,
  FulfillmentStatus,
  Order,
  OrderLine,
  OrdersPage,
  OrdersQuery,
  ProfileInput,
} from '@/lib/account/types';
import type { Session } from '@/lib/auth/types';
import type { MockOrder } from '@/lib/cart/types';
import { paginate } from '@/lib/listing/pagination';
import type { Money } from '@/lib/types';

import type { AccountContext } from '../provider';
import { mockProducts } from './products';

/*
 * Mock customer accounts. Every email gets a customer with two addresses and the same six
 * orders (one per status), dated back from today. For the other states:
 *   new…@   (e.g. new.shopper@example.com)  no orders, no addresses
 *   many…@  (e.g. many@example.com)         24 orders, for "Load more orders"
 * The last order from the checkout preview is added when it is this customer's.
 */

const DAY = 86_400_000;
export const ORDERS_PAGE_SIZE = 10;
const MANY = 24;

const inr = (amount: number): Money => ({ amount, currencyCode: 'INR' });
const isNew = (session: Session) => /^new\b|^new\d/.test(session.email);
const isMany = (session: Session) => /^many\b|^many\d/.test(session.email);

/* -------------------------------------------------------------------- Customer */

/** In memory, so profile and address changes last until the server restarts. */
const customers = new Map<string, Customer>();

function seedAddresses(session: Session): Address[] {
  const person = { firstName: session.firstName, lastName: 'Sharma', phone: '9876543210' };
  return [
    {
      id: 'address-home',
      ...person,
      address1: '14, Lake View Road',
      address2: 'Indiranagar',
      landmark: 'Near the park',
      city: 'Bengaluru',
      state: 'Karnataka',
      zip: '560001',
      country: 'India',
    },
    {
      id: 'address-work',
      ...person,
      address1: '3rd floor, Trade Centre',
      address2: 'Nariman Point',
      landmark: '',
      city: 'Mumbai',
      state: 'Maharashtra',
      zip: '400001',
      country: 'India',
    },
  ];
}

export function getMockCustomer(session: Session): Customer {
  const existing = customers.get(session.customerId);
  if (existing) return existing;
  const addresses = isNew(session) ? [] : seedAddresses(session);
  const customer: Customer = {
    id: session.customerId,
    firstName: session.firstName,
    lastName: isNew(session) ? '' : 'Sharma',
    email: session.email,
    phone: isNew(session) ? '' : '9876543210',
    acceptsMarketing: false,
    whatsappUpdates: false,
    addresses,
    defaultAddressId: addresses[0]?.id ?? null,
  };
  customers.set(session.customerId, customer);
  return customer;
}

/** Stores a changed copy (never mutates what a page is rendering from). */
function store(session: Session, change: Partial<Customer>): Customer {
  const next = { ...getMockCustomer(session), ...change };
  customers.set(session.customerId, next);
  return next;
}

export const updateMockCustomer = (session: Session, input: ProfileInput) => store(session, input);

export function createMockAddress(session: Session, input: AddressInput, makeDefault: boolean) {
  const { addresses, defaultAddressId } = getMockCustomer(session);
  const address: Address = { ...input, id: `address-${crypto.randomUUID()}`, country: 'India' };
  return store(session, {
    addresses: [...addresses, address],
    // The first address is the default one.
    defaultAddressId: makeDefault || !addresses.length ? address.id : defaultAddressId,
  });
}

export function updateMockAddress(
  session: Session,
  id: string,
  input: AddressInput,
  makeDefault: boolean,
) {
  const { addresses, defaultAddressId } = getMockCustomer(session);
  if (!addresses.some((a) => a.id === id)) return null;
  return store(session, {
    addresses: addresses.map((a) => (a.id === id ? { ...a, ...input } : a)),
    defaultAddressId: makeDefault ? id : defaultAddressId,
  });
}

export function deleteMockAddress(session: Session, id: string) {
  const customer = getMockCustomer(session);
  const addresses = customer.addresses.filter((a) => a.id !== id);
  if (addresses.length === customer.addresses.length) return null;
  return store(session, {
    addresses,
    // Deleting the default promotes the next one.
    defaultAddressId:
      customer.defaultAddressId === id ? (addresses[0]?.id ?? null) : customer.defaultAddressId,
  });
}

export function setMockDefaultAddress(session: Session, id: string) {
  const exists = getMockCustomer(session).addresses.some((a) => a.id === id);
  return exists ? store(session, { defaultAddressId: id }) : null;
}

/* ---------------------------------------------------------------------- Orders */

type Seed = {
  status: FulfillmentStatus;
  daysAgo: number;
  /** Product handle, colour index, size index, quantity. */
  lines: [handle: string, colour: number, size: number, quantity: number][];
  discount?: number;
  paymentMethod: string;
};

const SEEDS: Seed[] = [
  {
    status: 'Processing',
    daysAgo: 1,
    lines: [['kurti-ivory-chanderi-01', 0, 2, 1]],
    paymentMethod: 'UPI',
  },
  {
    status: 'Shipped',
    daysAgo: 5,
    lines: [
      ['saree-ivory-banarasi-01', 0, 0, 1],
      ['kurti-green-linen-04', 0, 1, 1],
    ],
    discount: 500,
    paymentMethod: 'Card',
  },
  {
    status: 'Packed',
    daysAgo: 6,
    lines: [['kurti-blush-cotton-03', 0, 2, 2]],
    paymentMethod: 'Cash on delivery',
  },
  {
    status: 'Delivered',
    daysAgo: 34,
    lines: [['lehenga-green-silk-04', 0, 2, 1]],
    paymentMethod: 'Card',
  },
  {
    status: 'Returned',
    daysAgo: 62,
    lines: [['kurti-maroon-silk-02', 0, 1, 1]],
    paymentMethod: 'UPI',
  },
  {
    status: 'Cancelled',
    daysAgo: 97,
    lines: [['saree-blue-linen-07', 0, 0, 1]],
    paymentMethod: 'UPI',
  },
];

function lineFor(handle: string, colour: string, size: string, quantity: number, price?: Money) {
  const product = mockProducts.find((p) => p.handle === handle);
  const variant = product?.variants.find((v) => v.colour === colour && v.size === size);
  const line: OrderLine = {
    id: `${handle}-${colour}-${size}`,
    variantId: variant?.id ?? null,
    productHandle: handle,
    productType: product?.productType ?? '',
    title: product?.title ?? '[Product name]',
    colour,
    size,
    quantity,
    price: price ?? variant?.price ?? inr(0),
    image: variant?.image ?? null,
  };
  return line;
}

/** Hours from placing an order to each step. */
const STEP_HOURS: Partial<Record<FulfillmentStatus, number>> = { Packed: 20, Shipped: 44 };

function timelineFor(status: FulfillmentStatus, placedAt: number): Order['timeline'] {
  const at = (hours: number) => new Date(placedAt + hours * 3_600_000).toISOString();
  const placed = { status: 'Placed' as const, at: at(0) };
  const packed = { status: 'Packed' as const, at: at(STEP_HOURS.Packed!) };
  const shipped = { status: 'Shipped' as const, at: at(STEP_HOURS.Shipped!) };
  const delivered = { status: 'Delivered' as const, at: at(24 * 6) };
  switch (status) {
    case 'Processing':
      return [placed];
    case 'Packed':
      return [placed, packed];
    case 'Shipped':
      return [placed, packed, shipped];
    case 'Delivered':
      return [placed, packed, shipped, delivered];
    case 'Returned':
      return [placed, packed, shipped, delivered, { status, at: at(24 * 13) }];
    case 'Cancelled':
      return [placed, { status, at: at(6) }];
  }
}

function orderFrom(seed: Seed, number: number, daysAgo: number, address: Address, today: number) {
  const placedAt = today - daysAgo * DAY;
  const lines = seed.lines.flatMap(([handle, colourIndex, sizeIndex, quantity]) => {
    const product = mockProducts.find((p) => p.handle === handle);
    const colour = product?.swatches[colourIndex]?.name;
    const size = product?.options.find((o) => o.name === 'Size')?.values[sizeIndex];
    return colour && size ? [lineFor(handle, colour, size, quantity)] : [];
  });
  const subtotal = lines.reduce((sum, l) => sum + l.price.amount * l.quantity, 0);
  const discount = seed.discount ?? 0;
  const hasTracking = ['Shipped', 'Delivered', 'Returned'].includes(seed.status);
  const order: Order = {
    id: `mock-${number}`,
    number,
    processedAt: new Date(placedAt).toISOString(),
    financialStatus:
      seed.status === 'Cancelled' || seed.status === 'Returned'
        ? 'Refunded'
        : seed.paymentMethod === 'Cash on delivery'
          ? 'Pending'
          : 'Paid',
    fulfillmentStatus: seed.status,
    lines,
    itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotal: inr(subtotal),
    discount: inr(discount),
    shipping: inr(0),
    total: inr(subtotal - discount),
    paymentMethod: seed.paymentMethod,
    shippingAddress: address,
    ...(hasTracking && {
      tracking: {
        courier: '[Courier]',
        awb: `${number}00${number}`,
        url: `https://example.com/track/${number}00${number}`,
        expectedBy: new Date(placedAt + 8 * DAY).toISOString(),
      },
    }),
    timeline: timelineFor(seed.status, placedAt),
  };
  return order;
}

/** The checkout preview's order in the account's shape. Delivery has not started. */
function fromPreview(order: MockOrder): Order {
  const [firstName = '', ...rest] = order.address.name.split(' ');
  const lines = order.lines.map((l) =>
    lineFor(l.productHandle, l.colour, l.size, l.quantity, l.price),
  );
  return {
    id: order.id,
    number: order.number,
    processedAt: order.createdAt,
    financialStatus: order.payment === 'cod' ? 'Pending' : 'Paid',
    fulfillmentStatus: 'Processing',
    lines,
    itemCount: lines.reduce((sum, l) => sum + l.quantity, 0) + order.moreLines,
    subtotal: order.cost.subtotal,
    discount: order.cost.discountTotal,
    shipping: inr(0),
    total: order.cost.total,
    paymentMethod: order.payment === 'cod' ? 'Cash on delivery' : 'UPI / card',
    shippingAddress: {
      id: `address-${order.id}`,
      firstName,
      lastName: rest.join(' '),
      address1: order.address.address1,
      address2: order.address.address2,
      landmark: '',
      city: order.address.city,
      state: order.address.state,
      zip: order.address.pin,
      phone: order.phone,
      country: 'India',
    },
    timeline: [{ status: 'Placed', at: order.createdAt }],
  };
}

/** Like Shopify: an order is yours if you placed it signed in, or used your email. */
function isOwn(order: MockOrder, session: Session): boolean {
  return order.customerId
    ? order.customerId === session.customerId
    : order.email?.toLowerCase() === session.email;
}

/** Newest first. */
export function mockOrdersFor({ session, lastOrder }: AccountContext, now = Date.now()): Order[] {
  const orders: Order[] = [];
  if (!isNew(session)) {
    const [home] = seedAddresses(session);
    const today = Math.floor(now / DAY) * DAY + 6 * 3_600_000; // 11:30 in India
    const total = isMany(session) ? MANY : SEEDS.length;
    for (let i = 0; i < total; i++) {
      // Beyond the six: the same orders again, delivered, further back.
      const seed = SEEDS[i % SEEDS.length]!;
      const older = Math.floor(i / SEEDS.length) * 100;
      orders.push(
        orderFrom(
          older ? { ...seed, status: 'Delivered' } : seed,
          1048 - i,
          seed.daysAgo + older,
          home!,
          today,
        ),
      );
    }
  }
  if (lastOrder && isOwn(lastOrder, session)) orders.push(fromPreview(lastOrder));
  return orders.sort((a, b) => b.processedAt.localeCompare(a.processedAt));
}

export function getMockOrders(
  context: AccountContext,
  { after, first = ORDERS_PAGE_SIZE, filter = 'all' }: OrdersQuery,
): OrdersPage {
  const matching = mockOrdersFor(context).filter((o) => matchesFilter(o.fulfillmentStatus, filter));
  const page = paginate(matching, { first, after, page: 1 });
  return { orders: page.items, pageInfo: page.pageInfo };
}
