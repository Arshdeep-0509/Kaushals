'use server';

import { codeStore } from '@/lib/auth/codes';
import { mockCustomer } from '@/lib/auth/customer';
import { endSession, getSession, startSession } from '@/lib/auth/server';
import { CODE_LENGTH, type Session } from '@/lib/auth/types';
import { customerForSignIn } from '@/lib/data';
import { env } from '@/lib/env';
import { newsletterSchema } from '@/lib/schemas';

/*
 * Mock sign-in: an email, then a 6-digit code.
 *
 * Shopify mapping (Customer Account API, OAuth 2.0 with PKCE). Keep the UI and the session
 * cookie; the two actions become the two ends of the redirect:
 *   requestCode -> build the /authorize URL (client_id, redirect_uri, scope, state, nonce,
 *                  code_challenge, login_hint = email), keep the verifier and state in a
 *                  short-lived httpOnly cookie, and redirect. Shopify emails the code.
 *   verifyCode  -> becomes the /account/callback route handler: check state, exchange the
 *                  code and verifier for tokens, read `customer { id firstName
 *                  emailAddress }`, then startSession().
 *   signOut     -> endSession(), then redirect to Shopify's end_session endpoint.
 */

export type RequestCodeResult =
  | { ok: true; /** Development only: shown in a toast. */ devCode?: string }
  | { ok: false; error: string };

export type VerifyCodeResult =
  | { ok: true; session: Session }
  | { ok: false; error: string; /** The code is dead: ask for a new one. */ needsNewCode: boolean };

const NOT_AVAILABLE = 'Sign-in is not available yet.';

/** Trimmed and lowercased, so "A@x.com" and "a@x.com" are one customer. Null when invalid. */
function cleanEmail(email: unknown): string | null {
  const parsed = newsletterSchema.safeParse({ email });
  if (!parsed.success || parsed.data.email.length > 254) return null;
  return parsed.data.email.toLowerCase();
}

/** Sends a code. Never reveals whether the address already has an account. */
export async function requestCode(email: string): Promise<RequestCodeResult> {
  if (!env.USE_MOCK_DATA) return { ok: false, error: NOT_AVAILABLE };
  const address = cleanEmail(email);
  if (!address) return { ok: false, error: 'Enter a valid email address.' };

  const issued = codeStore.issue(address);
  if (!issued.ok) {
    const minutes = issued.retryInMinutes;
    return {
      ok: false,
      error: `Too many codes requested. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
    };
  }
  if (process.env.NODE_ENV !== 'development') return { ok: true };
  console.info(`[auth] Sign-in code for ${address}: ${issued.code}`);
  return { ok: true, devCode: issued.code };
}

/** Checks the code and starts the session. Five wrong codes end that code. */
export async function verifyCode(email: string, code: string): Promise<VerifyCodeResult> {
  if (!env.USE_MOCK_DATA) return { ok: false, error: NOT_AVAILABLE, needsNewCode: false };
  const address = cleanEmail(email);
  const wellFormed = typeof code === 'string' && new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code);
  if (!address || !wellFormed) {
    return { ok: false, error: 'Enter the 6-digit code.', needsNewCode: false };
  }

  switch (codeStore.check(address, code, env.USE_MOCK_DATA)) {
    case 'wrong':
      return { ok: false, error: 'That code didn’t match. Try again.', needsNewCode: false };
    case 'locked':
      return {
        ok: false,
        error: 'Too many wrong codes. Request a new code to continue.',
        needsNewCode: true,
      };
    case 'expired':
      return {
        ok: false,
        error: 'That code has expired. Request a new code to continue.',
        needsNewCode: true,
      };
    case 'ok': {
      // The name may have been changed in the profile since the last sign-in.
      const found = mockCustomer(address);
      const customer = await customerForSignIn(found);
      const session = { ...found, firstName: customer?.firstName ?? found.firstName };
      await startSession(session);
      return { ok: true, session };
    }
  }
}

export async function signOut(): Promise<void> {
  await endSession();
}

/** The session for useSession(), fetched after hydration when the hint cookie is there. */
export async function getCurrentSession(): Promise<Session | null> {
  return getSession();
}
