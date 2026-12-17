import { createHash } from 'node:crypto';

import type { Session } from './types';

/** "ananya.rao@example.com" -> "Ananya"; "there" when the address holds no name. */
export function firstNameFrom(email: string): string {
  const word = (email.split('@')[0] ?? '').split(/[^\p{L}]+/u).find(Boolean);
  if (!word) return 'there';
  return (word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).slice(0, 40);
}

/**
 * The mock customer for an email: the same address always gives the same id, so there is
 * nothing to create or store. Shopify creates the customer on first sign-in.
 */
export function mockCustomer(email: string): Session {
  const id = createHash('sha256').update(email).digest('hex').slice(0, 16);
  return {
    customerId: `gid://shopify/Customer/mock-${id}`,
    email,
    firstName: firstNameFrom(email),
  };
}
