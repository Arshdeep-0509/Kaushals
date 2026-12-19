import { jwtVerify, SignJWT } from 'jose';

import { env } from '@/lib/env';

import type { Session } from './types';

/*
 * The session token: a JWT signed with SESSION_SECRET (HS256). Server only, but free of
 * next/headers, because src/proxy.ts verifies it too.
 *
 * Shopify: the Customer Account API returns an access and a refresh token. Keep this
 * cookie, but let it hold those tokens (encrypted) instead of the customer fields.
 */

export const SESSION_COOKIE = 'kaushals_session';
/** Readable by the browser and worthless on its own: "1" means the session is worth fetching. */
export const SESSION_HINT_COOKIE = 'kaushals_signed_in';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

/** Mock mode only (there is no real customer data); env.ts requires a secret otherwise. */
const MOCK_SECRET = 'mock-only-session-secret-never-used-with-real-data';
const secret = new TextEncoder().encode(env.SESSION_SECRET ?? MOCK_SECRET);

export async function signSession({ customerId, email, firstName }: Session): Promise<string> {
  return new SignJWT({ email, firstName })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(customerId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret);
}

/** Null for a missing, tampered, expired or malformed token. */
export async function verifySession(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
    const { sub, email, firstName } = payload;
    if (!sub || typeof email !== 'string' || typeof firstName !== 'string') return null;
    return { customerId: sub, email, firstName };
  } catch {
    return null;
  }
}
