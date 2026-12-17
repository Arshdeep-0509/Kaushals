import type { Image, Money } from '@/lib/types';

/*
 * Cart shapes, mirroring the Shopify Storefront Cart object so the mock can be swapped for
 * cartCreate / cartLinesAdd / … without touching the UI. Client-safe (types only).
 */

export type CartMerchandise = {
  variantId: string;
  productHandle: string;
  title: string;
  productType: string;
  colour: string;
  size: string;
  image: Image | null;
  price: Money;
  compareAtPrice: Money | null;
  quantityAvailable: number;
  /** False when the variant sold out after it was added: the line blocks checkout. */
  available: boolean;
  /** Sizes of the same colour, for changing size in the bag. */
  sizeOptions: { size: string; variantId: string; available: boolean }[];
};

export type CartLine = {
  /** Stable line id (Shopify: CartLine.id). */
  id: string;
  quantity: number;
  merchandise: CartMerchandise;
};

export type CartDiscountCode = {
  code: string;
  /** False when the code exists in the cart but does not apply (unknown, or rules not met). */
  applicable: boolean;
};

export type CartCost = {
  /** Sum of line prices x quantities. */
  subtotal: Money;
  /** Subtotal less discounts (before shipping and tax, which checkout adds). */
  total: Money;
  /** Total saved by discount codes. */
  discountTotal: Money;
  /** Sum of compare-at (MRP) prices x quantities, for "You save". */
  compareAtSubtotal: Money;
};

export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  lines: CartLine[];
  cost: CartCost;
  discountCodes: CartDiscountCode[];
  note: string;
  buyerIdentity?: { email?: string };
};

/** Server action result: the cart after the change (unchanged on failure) plus any error. */
export type CartActionResult = { ok: true; cart: Cart } | { ok: false; error: string; cart: Cart };

/** Client-side preview of a line being added, for the optimistic update. */
export type CartLinePreview = Omit<CartMerchandise, 'variantId' | 'available' | 'sizeOptions'> &
  Partial<Pick<CartMerchandise, 'sizeOptions'>>;

/** Mock order from the checkout preview (Shopify creates real orders in production). */
export type MockOrder = {
  id: string;
  /** Display number, e.g. 1042. */
  number: number;
  createdAt: string;
  /** Set when it was placed signed in. */
  customerId?: string;
  email: string | null;
  phone: string;
  firstName: string;
  lines: {
    title: string;
    productHandle: string;
    colour: string;
    size: string;
    quantity: number;
    price: Money;
  }[];
  /** Pieces beyond the stored lines (the order cookie keeps at most 10 lines). */
  moreLines: number;
  cost: CartCost;
  address: {
    name: string;
    address1: string;
    address2: string;
    city: string;
    state: string;
    pin: string;
    country: 'India';
  };
  payment: 'online' | 'cod';
};
