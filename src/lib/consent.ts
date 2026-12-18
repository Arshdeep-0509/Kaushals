/*
 * Cookie consent: the visitor's choice, stored in the first-party cookie "kaushals_consent"
 * as JSON for 12 months. Pure helpers (no DOM) so they can be tested and read on the
 * server; the React side is components/layout/consent.tsx (useConsent).
 */

export const CONSENT_COOKIE = 'kaushals_consent';
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 365; // 12 months, in seconds
const VERSION = 1;

export type ConsentCategory = 'analytics' | 'marketing';

export type Consent = {
  v: typeof VERSION;
  /** Always true: the store cannot work without its own cookies (bag, session). */
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  /** When the choice was made (ISO 8601). */
  at: string;
};

export type ConsentChoice = Pick<Consent, ConsentCategory>;

export const ALL: ConsentChoice = { analytics: true, marketing: true };
export const NECESSARY_ONLY: ConsentChoice = { analytics: false, marketing: false };

export function makeConsent(choice: ConsentChoice, now: Date): Consent {
  return {
    v: VERSION,
    necessary: true,
    analytics: choice.analytics,
    marketing: choice.marketing,
    at: now.toISOString(),
  };
}

/** The stored choice, or null when missing, unreadable or from an older version. */
export function parseConsent(raw: string | undefined | null): Consent | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(decodeURIComponent(raw));
    if (typeof value !== 'object' || value === null) return null;
    const { v, analytics, marketing, at } = value as Record<string, unknown>;
    if (v !== VERSION || typeof analytics !== 'boolean' || typeof marketing !== 'boolean') {
      return null;
    }
    return makeConsent({ analytics, marketing }, new Date(typeof at === 'string' ? at : 0));
  } catch {
    return null;
  }
}

/** The cookie's value from a Cookie header / document.cookie string. */
export function readConsentCookie(cookieHeader: string): string | undefined {
  for (const part of cookieHeader.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === CONSENT_COOKIE) return rest.join('=');
  }
  return undefined;
}

/** A Set-Cookie / document.cookie string for the choice. */
export function serializeConsent(consent: Consent, secure: boolean): string {
  return [
    `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(consent))}`,
    'Path=/',
    `Max-Age=${CONSENT_MAX_AGE}`,
    'SameSite=Lax',
    ...(secure ? ['Secure'] : []),
  ].join('; ');
}
