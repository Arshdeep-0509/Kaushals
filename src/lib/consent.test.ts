import { describe, expect, it } from 'vitest';

import {
  ALL,
  CONSENT_COOKIE,
  NECESSARY_ONLY,
  makeConsent,
  parseConsent,
  readConsentCookie,
  serializeConsent,
} from './consent';

const now = new Date('2026-12-18T10:00:00.000Z');

describe('consent cookie', () => {
  it('round-trips a choice through the cookie string', () => {
    const consent = makeConsent({ analytics: true, marketing: false }, now);
    const cookie = serializeConsent(consent, true);
    expect(cookie).toContain(`${CONSENT_COOKIE}=`);
    expect(cookie).toContain('Max-Age=31536000');
    expect(cookie).toContain('Secure');
    const value = cookie.split(';')[0]!.slice(CONSENT_COOKIE.length + 1);
    expect(parseConsent(readConsentCookie(`a=1; ${CONSENT_COOKIE}=${value}; b=2`))).toEqual(
      consent,
    );
  });

  it('always keeps necessary cookies on', () => {
    expect(makeConsent(NECESSARY_ONLY, now).necessary).toBe(true);
    expect(makeConsent(ALL, now)).toMatchObject({ analytics: true, marketing: true });
  });

  it('treats missing, malformed or old values as no choice', () => {
    expect(parseConsent(undefined)).toBeNull();
    expect(parseConsent('not json')).toBeNull();
    expect(
      parseConsent(encodeURIComponent('{"v":0,"analytics":true,"marketing":true}')),
    ).toBeNull();
    expect(
      parseConsent(encodeURIComponent('{"v":1,"analytics":"yes","marketing":true}')),
    ).toBeNull();
    expect(readConsentCookie('other=1')).toBeUndefined();
  });

  it('omits Secure on http (local development)', () => {
    expect(serializeConsent(makeConsent(ALL, now), false)).not.toContain('Secure');
  });
});
