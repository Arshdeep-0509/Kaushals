import 'server-only';

import * as z from 'zod/mini';

import {
  BUDGET_RANGES,
  CONTACT_MESSAGES,
  MESSAGE_MAX,
  MESSAGE_MIN,
  ORDER_NUMBER,
  todayInIndia,
} from '@/lib/contact';
import { INDIAN_STATES } from '@/lib/india';

/*
 * Zod schemas for server actions (server-only; clients use src/lib/validation.ts).
 * zod/mini keeps the client bundle small; the API is functional (checks, pipe).
 */

export const newsletterSchema = z.object({
  email: z.pipe(
    z.string().check(z.trim(), z.minLength(1, 'Enter your email address.')),
    z.email('Enter a valid email address.'),
  ),
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;

export const backInStockSchema = z.object({
  handle: z.string().check(z.minLength(1), z.maxLength(120), z.regex(/^[a-z0-9-]+$/)),
  variantId: z.string().check(z.minLength(1), z.maxLength(200)),
  email: newsletterSchema.shape.email,
});

export type BackInStockInput = z.infer<typeof backInStockSchema>;

/** A wishlist sent from the browser (account sync). Mirrors lib/wishlist/store.ts. */
export const wishlistSchema = z
  .array(
    z.object({
      handle: backInStockSchema.shape.handle,
      variantId: z.optional(z.string().check(z.maxLength(200))),
      colour: z.optional(z.string().check(z.maxLength(60))),
      priceAtAdd: z.optional(z.number().check(z.nonnegative())),
      availableAtAdd: z.optional(z.boolean()),
      addedAt: z.iso.datetime(),
    }),
  )
  .check(z.maxLength(100));

/* Checkout preview (mock order). Mirrors the client rules in lib/validation.ts. */
const required = (message: string) =>
  z.string().check(z.trim(), z.minLength(1, message), z.maxLength(120));

/** With or without +91 / 0, spaces and dashes. */
const mobile = z
  .string()
  .check(
    z.refine(
      (v) => /^[6-9]\d{9}$/.test(v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')),
      'Enter a 10-digit mobile number.',
    ),
  );
const optional = z.string().check(z.trim(), z.maxLength(120));

/** Address book form. Mirrors components/account/address-form.tsx. */
export const addressSchema = z.object({
  firstName: required('Enter your first name.'),
  lastName: required('Enter your last name.'),
  phone: mobile,
  zip: z.string().check(z.trim(), z.regex(/^[1-9]\d{5}$/, 'Enter a 6-digit PIN code.')),
  address1: required('Enter your address.'),
  address2: optional,
  landmark: optional,
  city: required('Enter your city.'),
  state: z.enum(INDIAN_STATES, 'Select a state.'),
});

/** Profile form and preference switches: any subset. */
export const profileSchema = z.partial(
  z.object({
    firstName: required('Enter your first name.'),
    lastName: optional,
    phone: z.union([z.literal(''), mobile], 'Enter a 10-digit mobile number.'),
    acceptsMarketing: z.boolean(),
    whatsappUpdates: z.boolean(),
  }),
);

/** Contact form. Mirrors components/pages/contact-form.tsx. */
export const contactSchema = z
  .object({
    name: required(CONTACT_MESSAGES.name),
    email: newsletterSchema.shape.email,
    phone: z.union([z.literal(''), mobile], 'Enter a 10-digit mobile number.'),
    orderNumber: z.union(
      [z.literal(''), z.string().check(z.trim(), z.regex(ORDER_NUMBER))],
      CONTACT_MESSAGES.order,
    ),
    topic: z.enum(['order', 'returns', 'sizing', 'bridal', 'other']),
    message: z
      .string()
      .check(
        z.trim(),
        z.minLength(MESSAGE_MIN, CONTACT_MESSAGES.message),
        z.maxLength(MESSAGE_MAX, CONTACT_MESSAGES.messageLong),
      ),
    bridal: z.optional(
      z.object({
        eventDate: z.union(
          [z.literal(''), z.iso.date().check(z.refine((date) => date >= todayInIndia()))],
          CONTACT_MESSAGES.date,
        ),
        budget: z.union([z.literal(''), z.enum(BUDGET_RANGES)], 'Choose a budget range.'),
        method: z.enum(['whatsapp', 'call', 'email']),
      }),
    ),
    trap: z.string().check(z.maxLength(500)),
    elapsed: z.number(),
  })
  .check(
    z.refine((v) => !v.bridal || v.bridal.method === 'email' || v.phone.trim() !== '', {
      path: ['phone'],
      error: CONTACT_MESSAGES.phoneNeeded,
    }),
  );

export const checkoutSchema = z.object({
  contact: z.string().check(
    z.trim(),
    z.maxLength(120),
    z.refine(
      (v) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ||
        /^[6-9]\d{9}$/.test(v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')),
      'Enter an email address or a 10-digit mobile number.',
    ),
  ),
  marketing: z.boolean(),
  firstName: required('Enter your first name.'),
  lastName: z.string().check(z.trim(), z.maxLength(120)),
  pin: z.string().check(z.trim(), z.regex(/^[1-9]\d{5}$/, 'Enter a 6-digit PIN code.')),
  address1: required('Enter your address.'),
  address2: z.string().check(z.trim(), z.maxLength(120)),
  city: required('Enter your city.'),
  state: required('Select a state.'),
  phone: mobile,
  payment: z.enum(['online', 'cod']),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
