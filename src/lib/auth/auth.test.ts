import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';

import { CODE_TTL_MS, CodeStore, MASTER_CODE, MAX_ATTEMPTS, REQUEST_WINDOW_MS } from './codes';
import { firstNameFrom, mockCustomer } from './customer';
import { loginHref, safeNextPath } from './next-path';
import { signSession, verifySession } from './session';

describe('safeNextPath', () => {
  it('keeps paths on this site, with their query and hash', () => {
    expect(safeNextPath('/account/orders/1?tab=a#items')).toBe('/account/orders/1?tab=a#items');
    expect(safeNextPath('/wishlist')).toBe('/wishlist');
  });

  it.each([
    null,
    undefined,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/x/..//evil.example',
    'javascript:alert(1)',
    'account',
    '/account/login',
    '/account/login?next=/account/login',
  ])('refuses %j', (raw) => {
    expect(safeNextPath(raw)).toBe('/account');
  });

  it('round-trips through the sign-in link', () => {
    const href = loginHref('/shop?colour=ivory&size=m');
    const next = new URL(href, 'http://x').searchParams.get('next');
    expect(safeNextPath(next)).toBe('/shop?colour=ivory&size=m');
  });
});

describe('CodeStore', () => {
  const email = 'ananya@example.com';
  const issue = (store: CodeStore, now = 0) => {
    const result = store.issue(email, now);
    if (!result.ok) throw new Error('rate limited');
    return result.code;
  };
  const wrongFor = (code: string) => (code === '111111' ? '222222' : '111111');

  it('accepts the issued code once', () => {
    const store = new CodeStore();
    const code = issue(store);
    expect(code).toMatch(/^\d{6}$/);
    expect(store.check('other@example.com', code, false, 1)).toBe('expired');
    expect(store.check(email, code, false, 1)).toBe('ok');
    expect(store.check(email, code, false, 2)).toBe('expired');
  });

  it('accepts the master code only when allowed, and only after a request', () => {
    const store = new CodeStore();
    expect(store.check(email, MASTER_CODE, true, 0)).toBe('expired');
    issue(store);
    expect(store.check(email, MASTER_CODE, true, 1)).toBe('ok');
  });

  it('locks after 5 wrong codes, even for the right one, until a new code', () => {
    const store = new CodeStore();
    const code = issue(store);
    for (let i = 1; i < MAX_ATTEMPTS; i++) {
      expect(store.check(email, wrongFor(code), false, 1)).toBe('wrong');
    }
    expect(store.check(email, wrongFor(code), false, 1)).toBe('locked');
    expect(store.check(email, code, false, 1)).toBe('locked');
    expect(store.check(email, issue(store, 2), false, 3)).toBe('ok');
  });

  it('expires codes', () => {
    const store = new CodeStore();
    const code = issue(store);
    expect(store.check(email, code, false, CODE_TTL_MS)).toBe('expired');
  });

  it('allows 3 requests per 10 minutes per email', () => {
    const store = new CodeStore();
    issue(store, 0);
    issue(store, 1000);
    issue(store, 2000);
    expect(store.issue(email, 3000)).toEqual({ ok: false, retryInMinutes: 10 });
    expect(store.issue('other@example.com', 3000).ok).toBe(true);
    expect(store.issue(email, REQUEST_WINDOW_MS + 1).ok).toBe(true);
  });
});

describe('mock customer', () => {
  it('takes the first name from the address', () => {
    expect(firstNameFrom('ananya.rao@example.com')).toBe('Ananya');
    expect(firstNameFrom('RIYA99@example.com')).toBe('Riya');
    expect(firstNameFrom('42@example.com')).toBe('there');
  });

  it('gives each address one stable id', () => {
    const a = mockCustomer('a@example.com').customerId;
    expect(mockCustomer('a@example.com').customerId).toBe(a);
    expect(mockCustomer('b@example.com').customerId).not.toBe(a);
  });
});

describe('session token', () => {
  const session = mockCustomer('ananya@example.com');

  it('round-trips', async () => {
    expect(await verifySession(await signSession(session))).toEqual(session);
  });

  it('rejects missing, tampered and foreign tokens', async () => {
    const token = await signSession(session);
    const [head, , signature] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ sub: 'x', email: 'x@x.x', firstName: 'X' }));
    const foreign = await new SignJWT({ email: 'x@x.x', firstName: 'X' })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('x')
      .sign(new TextEncoder().encode('a-different-secret-that-is-long-enough'));
    expect(await verifySession(undefined)).toBeNull();
    expect(await verifySession('junk')).toBeNull();
    expect(await verifySession(`${head}.${forged.toString('base64url')}.${signature}`)).toBeNull();
    expect(await verifySession(foreign)).toBeNull();
  });
});
