import type { Image, Money, PageInfo } from '@/lib/types';

/*
 * The signed-in customer's data, shaped like the Shopify Customer Account API
 * (Customer, CustomerAddress, Order, LineItem). Client-safe: types only.
 */

export type Address = {
  id: string;
  firstName: string;
  lastName: string;
  address1: string;
  address2: string;
  landmark: string;
  city: string;
  state: string;
  /** 6-digit PIN code. */
  zip: string;
  /** 10 digits, without +91. */
  phone: string;
  country: 'India';
};

/** What the address form sends (Shopify: CustomerAddressInput). */
export type AddressInput = Omit<Address, 'id' | 'country'>;

export type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  acceptsMarketing: boolean;
  /** Order updates on WhatsApp. Shopify: a customer metafield. */
  whatsappUpdates: boolean;
  addresses: Address[];
  defaultAddressId: string | null;
};

/** Any of the customer's own details (Shopify: CustomerUpdateInput). Email is the sign-in. */
export type ProfileInput = Partial<
  Pick<Customer, 'firstName' | 'lastName' | 'phone' | 'acceptsMarketing' | 'whatsappUpdates'>
>;

export type FulfillmentStatus =
  'Processing' | 'Packed' | 'Shipped' | 'Delivered' | 'Cancelled' | 'Returned';

export type FinancialStatus = 'Paid' | 'Pending' | 'Refunded';

export type OrderLine = {
  id: string;
  /** Null when the variant no longer exists (no "Buy again"). */
  variantId: string | null;
  productHandle: string;
  productType: string;
  title: string;
  colour: string;
  size: string;
  quantity: number;
  /** Unit price paid. */
  price: Money;
  image: Image | null;
};

export type OrderTracking = {
  courier: string;
  awb: string;
  url: string;
  /** ISO timestamp. */
  expectedBy: string;
};

export type Order = {
  id: string;
  /** Display number: "#1048". */
  number: number;
  /** ISO timestamp. */
  processedAt: string;
  financialStatus: FinancialStatus;
  fulfillmentStatus: FulfillmentStatus;
  lines: OrderLine[];
  /** Pieces in the order (may exceed `lines` for a very large preview order). */
  itemCount: number;
  subtotal: Money;
  discount: Money;
  shipping: Money;
  total: Money;
  paymentMethod: string;
  shippingAddress: Address;
  tracking?: OrderTracking;
  /** Oldest first. */
  timeline: { status: FulfillmentStatus | 'Placed'; at: string }[];
};

/** Filter pills on the mobile orders list. */
export const ORDER_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'returns', label: 'Returns' },
] as const;

export type OrderFilter = (typeof ORDER_FILTERS)[number]['value'];

export type OrdersQuery = {
  /** Cursor from a previous page's pageInfo.endCursor. */
  after?: string;
  /** Page size, 10 by default. */
  first?: number;
  filter?: OrderFilter;
};

export type OrdersPage = { orders: Order[]; pageInfo: PageInfo };
