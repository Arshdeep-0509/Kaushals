'use server';

import { refresh } from 'next/cache';

import {
  ORDER_FILTERS,
  type AddressInput,
  type Customer,
  type OrderFilter,
  type OrdersPage,
  type ProfileInput,
} from '@/lib/account/types';
import { getSession, startSession } from '@/lib/auth/server';
import type { Session } from '@/lib/auth/types';
import * as data from '@/lib/data';
import { addressSchema, profileSchema } from '@/lib/schemas';
import { normaliseMobile } from '@/lib/validation';

/*
 * Account server actions (mock). The data layer checks the session, so a customer can only
 * ever change their own account. Each success refreshes the router, so every account page
 * shows the new data. Shopify mutations: see lib/data/provider.ts.
 */

const MAX_ADDRESSES = 20;
const SIGNED_OUT = 'Please sign in again.';
const GONE = 'That address no longer exists.';

export type AccountResult =
  { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

type Issue = { path: PropertyKey[]; message: string };
const invalid = (issues: readonly Issue[]): AccountResult => {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) fieldErrors[String(issue.path[0] ?? 'form')] ??= issue.message;
  return { ok: false, error: 'Please check the highlighted fields.', fieldErrors };
};

const done = (customer: Customer | null, missing = SIGNED_OUT): AccountResult => {
  if (!customer) return { ok: false, error: missing };
  refresh();
  return { ok: true };
};

const isId = (id: unknown): id is string =>
  typeof id === 'string' && id.length > 0 && id.length <= 100;

/**
 * Orders for "Load more orders" and the mobile filter pills. getOrders checks the session;
 * null means signed out or bad input.
 */
export async function loadOrders(filter: OrderFilter, after?: string): Promise<OrdersPage | null> {
  if (!ORDER_FILTERS.some((f) => f.value === filter)) return null;
  if (after !== undefined && (typeof after !== 'string' || after.length > 200)) return null;
  return data.getOrders({ filter, after });
}

/* ----------------------------------------------------------------- Addresses */

export async function createAddress(
  input: AddressInput,
  makeDefault: boolean,
): Promise<AccountResult> {
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const customer = await data.getCustomer();
  if (customer && customer.addresses.length >= MAX_ADDRESSES) {
    return { ok: false, error: `You can save up to ${MAX_ADDRESSES} addresses.` };
  }
  const address = { ...parsed.data, phone: normaliseMobile(parsed.data.phone) };
  return done(await data.createAddress(address, makeDefault === true));
}

export async function updateAddress(
  id: string,
  input: AddressInput,
  makeDefault: boolean,
): Promise<AccountResult> {
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  if (!isId(id)) return { ok: false, error: GONE };
  const address = { ...parsed.data, phone: normaliseMobile(parsed.data.phone) };
  return done(await data.updateAddress(id, address, makeDefault === true), GONE);
}

export async function deleteAddress(id: string): Promise<AccountResult> {
  return isId(id) ? done(await data.deleteAddress(id), GONE) : { ok: false, error: GONE };
}

export async function setDefaultAddress(id: string): Promise<AccountResult> {
  return isId(id) ? done(await data.setDefaultAddress(id), GONE) : { ok: false, error: GONE };
}

/* ------------------------------------------------------------------- Profile */

/** Saves any of the details. The session carries the first name, so it is signed again. */
export async function updateProfile(
  input: ProfileInput,
): Promise<{ ok: true; session: Session } | Extract<AccountResult, { ok: false }>> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return invalid(parsed.error.issues) as Extract<AccountResult, { ok: false }>;
  }
  const changes = { ...parsed.data };
  if (changes.phone) changes.phone = normaliseMobile(changes.phone);
  const customer = await data.updateCustomer(changes);
  const session = await getSession();
  if (!customer || !session) return { ok: false, error: SIGNED_OUT };

  const next = { ...session, firstName: customer.firstName };
  if (next.firstName !== session.firstName) await startSession(next);
  refresh();
  return { ok: true, session: next };
}
