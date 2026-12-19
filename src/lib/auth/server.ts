import 'server-only';

import { cookies } from 'next/headers';

import {
  SESSION_COOKIE,
  SESSION_HINT_COOKIE,
  SESSION_MAX_AGE,
  signSession,
  verifySession,
} from './session';
import type { Session } from './types';

/**
 * The signed-in customer, or null. Reads cookies: call it from server actions, or from a
 * component inside <Suspense>. Server actions must call it themselves; src/proxy.ts only
 * guards page navigation.
 */
export async function getSession(): Promise<Session | null> {
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Sets both cookies (server actions only). */
export async function startSession(session: Session): Promise<void> {
  const jar = await cookies();
  const options = {
    path: '/',
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_MAX_AGE,
  };
  jar.set(SESSION_COOKIE, await signSession(session), { ...options, httpOnly: true });
  jar.set(SESSION_HINT_COOKIE, '1', { ...options, httpOnly: false });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(SESSION_HINT_COOKIE);
}
