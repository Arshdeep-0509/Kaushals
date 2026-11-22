/*
 * Client-side validation rules (no zod, so it stays out of the browser bundle).
 * Server actions validate again with the zod schemas in src/lib/schemas.ts, which are the
 * source of truth; keep these messages in sync with them.
 */

/** Pragmatic email shape check: something@something.tld, no spaces. */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const EMAIL_MESSAGES = {
  required: 'Enter your email address.',
  invalid: 'Enter a valid email address.',
} as const;

/** Returns an error message, or null when the email looks valid. */
export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return EMAIL_MESSAGES.required;
  if (!EMAIL_PATTERN.test(email)) return EMAIL_MESSAGES.invalid;
  return null;
}
