import { randomInt } from 'node:crypto';

import { CODE_LENGTH } from './types';

/*
 * Mock one-time codes, in memory (they reset with the server). Shopify sends and checks the
 * codes itself on its hosted sign-in page, so this file then goes away.
 */

const MINUTE = 60_000;
export const CODE_TTL_MS = 10 * MINUTE;
export const MAX_ATTEMPTS = 5;
export const MAX_REQUESTS = 3;
export const REQUEST_WINDOW_MS = 10 * MINUTE;
/** Accepted for any requested code while USE_MOCK_DATA=true (tests, demos). */
export const MASTER_CODE = '000000';

type Issued = { code: string; expiresAt: number; attempts: number };

export type IssueResult = { ok: true; code: string } | { ok: false; retryInMinutes: number };
export type CheckResult = 'ok' | 'wrong' | 'locked' | 'expired';

export class CodeStore {
  private issued = new Map<string, Issued>();
  private requests = new Map<string, number[]>();

  /** A new code for the email, replacing the last one. At most 3 in 10 minutes. */
  issue(email: string, now = Date.now()): IssueResult {
    this.prune(now);
    const recent = this.requests.get(email) ?? [];
    if (recent.length >= MAX_REQUESTS) {
      const wait = recent[0]! + REQUEST_WINDOW_MS - now;
      return { ok: false, retryInMinutes: Math.max(1, Math.ceil(wait / MINUTE)) };
    }
    const code = String(randomInt(10 ** CODE_LENGTH)).padStart(CODE_LENGTH, '0');
    this.requests.set(email, [...recent, now]);
    this.issued.set(email, { code, expiresAt: now + CODE_TTL_MS, attempts: 0 });
    return { ok: true, code };
  }

  /** Checks a code once. The right code is used up; the 5th wrong one locks it. */
  check(email: string, code: string, allowMaster: boolean, now = Date.now()): CheckResult {
    const entry = this.issued.get(email);
    if (!entry || entry.expiresAt <= now) return 'expired';
    if (entry.attempts >= MAX_ATTEMPTS) return 'locked';
    if (code === entry.code || (allowMaster && code === MASTER_CODE)) {
      this.issued.delete(email);
      return 'ok';
    }
    entry.attempts += 1;
    return entry.attempts >= MAX_ATTEMPTS ? 'locked' : 'wrong';
  }

  private prune(now: number) {
    for (const [email, entry] of this.issued) {
      if (entry.expiresAt <= now) this.issued.delete(email);
    }
    for (const [email, times] of this.requests) {
      const recent = times.filter((t) => t > now - REQUEST_WINDOW_MS);
      if (recent.length) this.requests.set(email, recent);
      else this.requests.delete(email);
    }
  }
}

// On globalThis, so a dev-server reload between the two steps does not lose the code.
const holder = globalThis as typeof globalThis & { __kaushalsCodes?: CodeStore };
export const codeStore = (holder.__kaushalsCodes ??= new CodeStore());
