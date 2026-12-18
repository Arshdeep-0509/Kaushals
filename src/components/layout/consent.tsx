'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import {
  ALL,
  makeConsent,
  NECESSARY_ONLY,
  parseConsent,
  readConsentCookie,
  serializeConsent,
  type Consent,
  type ConsentChoice,
} from '@/lib/consent';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';

/*
 * Cookie consent. The banner appears 1s after the first visit, never blocks the page (no
 * overlay, no focus trap) and is not shown again once a choice is stored. "Preferences"
 * (and the footer's "Cookie preferences" link) opens a dialog with per-category switches.
 * Read the choice anywhere with useConsent().
 */

const SHOW_AFTER_MS = 1000;

// The dialog (Radix) loads only when opened.
const ConsentDialog = dynamic(() => import('./consent-dialog').then((m) => m.ConsentDialog), {
  ssr: false,
});

const listeners = new Set<() => void>();
let cached: { raw: string | undefined; consent: Consent | null } = {
  raw: undefined,
  consent: null,
};

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function getSnapshot(): Consent | null {
  const raw = readConsentCookie(document.cookie);
  if (raw !== cached.raw) cached = { raw, consent: parseConsent(raw) };
  return cached.consent;
}

/** Server and hydration: unknown. */
const getServerSnapshot = () => undefined;

function store(choice: ConsentChoice) {
  document.cookie = serializeConsent(
    makeConsent(choice, new Date()),
    window.location.protocol === 'https:',
  );
  listeners.forEach((listener) => listener());
}

type ConsentContextValue = {
  /** The stored choice; null before one is made; undefined until mounted. */
  consent: Consent | null | undefined;
  save: (choice: ConsentChoice) => void;
  openPreferences: () => void;
};

const ConsentContext = React.createContext<ConsentContextValue | null>(null);

export function useConsent(): ConsentContextValue {
  const value = React.use(ConsentContext);
  if (!value) throw new Error('useConsent must be used inside <ConsentProvider>');
  return value;
}

export function ConsentProvider({ children }: { children: React.ReactNode }) {
  const consent = React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  // The dialog stays mounted after the first open so it can animate closed.
  const [dialogLoaded, setDialogLoaded] = React.useState(false);

  const value = React.useMemo<ConsentContextValue>(
    () => ({
      consent,
      save: store,
      openPreferences: () => {
        setDialogLoaded(true);
        setDialogOpen(true);
      },
    }),
    [consent],
  );

  return (
    <ConsentContext value={value}>
      {children}
      <ConsentBanner />
      {dialogLoaded ? (
        <ConsentDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          initial={consent ?? NECESSARY_ONLY}
          onSave={(choice) => {
            store(choice);
            setDialogOpen(false);
          }}
        />
      ) : null}
    </ConsentContext>
  );
}

/** The banner body, shared with the styleguide. */
export function ConsentCard({
  onAcceptAll,
  onNecessary,
  onPreferences,
  className,
}: {
  onAcceptAll: () => void;
  onNecessary: () => void;
  onPreferences: () => void;
  className?: string;
}) {
  return (
    <section
      aria-label="Cookie consent"
      data-consent-banner=""
      className={cn(
        'flex flex-col gap-3.5 border-t border-gold-soft bg-white px-5 pt-4 pb-4 text-brown shadow-toast',
        'md:max-w-[420px] md:gap-4 md:border md:p-6',
        className,
      )}
    >
      <p className="text-[14px] leading-relaxed md:text-[15px]">
        We use cookies to improve your experience and measure our store.{' '}
        <Link
          href={ROUTES.page('privacy')}
          className="underline decoration-gold underline-offset-4 hover:text-ink"
        >
          Privacy policy
        </Link>
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button onClick={onAcceptAll} className="h-11 flex-1 px-5 md:flex-none">
          Accept all
        </Button>
        <Button variant="outline" onClick={onNecessary} className="h-11 flex-1 px-5 md:flex-none">
          Only necessary
        </Button>
        <Button
          variant="link"
          onClick={onPreferences}
          aria-haspopup="dialog"
          className="min-h-11 w-full text-[14px] md:ml-1 md:w-auto"
        >
          Preferences
        </Button>
      </div>
    </section>
  );
}

function ConsentBanner() {
  const { consent, save, openPreferences } = useConsent();
  const [due, setDue] = React.useState(false);

  React.useEffect(() => {
    if (consent !== null) return;
    const timer = window.setTimeout(() => setDue(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [consent]);

  if (consent !== null || !due) return null;
  return (
    // Mobile: a bar right above whichever bottom bar is mounted. md+: a card bottom-left.
    <div className="fixed inset-x-0 bottom-(--bottom-ui-height,0px) z-(--z-tabbar) motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 md:right-auto md:bottom-6 md:left-6 print:hidden">
      <ConsentCard
        onAcceptAll={() => save(ALL)}
        onNecessary={() => save(NECESSARY_ONLY)}
        onPreferences={openPreferences}
      />
    </div>
  );
}

/** Footer link: reopens the preferences dialog. */
export function CookiePreferencesButton({ className }: { className?: string }) {
  const { openPreferences } = useConsent();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={openPreferences}
      className={cn('cursor-pointer', className)}
    >
      Cookie preferences
    </button>
  );
}
