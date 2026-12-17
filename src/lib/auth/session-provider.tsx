'use client';

import * as React from 'react';

import { getCurrentSession } from '@/app/actions/auth';
import { notify } from '@/components/ui/notify';
import { useMounted } from '@/hooks/use-mounted';

import type { Session } from './types';

/*
 * The session in the browser. Reading the cookie in the root layout would make every page
 * dynamic, so (like the bag) a readable hint cookie says whether there is anything to
 * fetch, and the session arrives after hydration. Pages that need it on the server call
 * getSession() from lib/auth/server instead.
 */

/** Same name as SESSION_HINT_COOKIE (session.ts is server code). */
const HINT = /(?:^|;\s*)kaushals_signed_in=1/;

const SIGNED_OUT_KEY = 'kaushals:signed-out';

/** The next page load shows "You’ve signed out". */
export function markSignedOut() {
  try {
    window.sessionStorage.setItem(SIGNED_OUT_KEY, '1');
  } catch {
    // Storage blocked: signed out all the same, just without the toast.
  }
}

function takeSignedOut(): boolean {
  try {
    const marked = window.sessionStorage.getItem(SIGNED_OUT_KEY) !== null;
    window.sessionStorage.removeItem(SIGNED_OUT_KEY);
    return marked;
  } catch {
    return false;
  }
}

type SessionContextValue = {
  session: Session | null;
  /** After signing in (the action returns the session) or out (null). */
  setSession: (session: Session | null) => void;
};

const SessionContext = React.createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);

  React.useEffect(() => {
    if (takeSignedOut()) notify('You’ve signed out');
  }, []);

  React.useEffect(() => {
    if (!HINT.test(document.cookie)) return;
    let cancelled = false;
    getCurrentSession()
      .then((current) => {
        // Never overwrite a sign-in that finished while this was on its way.
        if (!cancelled && current) setSession((existing) => existing ?? current);
      })
      .catch(() => {
        // Offline: the chrome keeps its signed-out links, which still lead to the right page.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = React.useMemo(() => ({ session, setSession }), [session]);
  return <SessionContext value={value}>{children}</SessionContext>;
}

/** The session; null during a component's own hydration pass, as the server rendered it. */
export function useSession(): SessionContextValue {
  const value = React.use(SessionContext);
  if (!value) throw new Error('useSession must be used inside <SessionProvider>');
  const mounted = useMounted();
  return mounted ? value : { ...value, session: null };
}
