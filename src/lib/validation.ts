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

/* ------------------------------------------------------------------ checkout */

/** Indian mobile: 10 digits starting 6–9 (an optional +91 / 0 prefix is stripped). */
export const MOBILE_PATTERN = /^[6-9]\d{9}$/;
/** Indian PIN code: 6 digits, not starting with 0. */
export const PIN_PATTERN = /^[1-9]\d{5}$/;

export const CHECKOUT_MESSAGES = {
  contact: 'Enter an email address or a 10-digit mobile number.',
  required: (field: string) => `Enter your ${field}.`,
  pin: 'Enter a 6-digit PIN code.',
  phone: 'Enter a 10-digit mobile number.',
  state: 'Select a state.',
} as const;

export const digitsOnly = (value: string) => value.replace(/\D/g, '');

/** Strips spaces, dashes, a leading +91 or 0. */
export function normaliseMobile(value: string): string {
  const digits = digitsOnly(value);
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function validateContact(value: string): string | null {
  const trimmed = value.trim();
  if (EMAIL_PATTERN.test(trimmed) || MOBILE_PATTERN.test(normaliseMobile(trimmed))) return null;
  return CHECKOUT_MESSAGES.contact;
}

export const validateRequired = (field: string) => (value: string) =>
  value.trim() ? null : CHECKOUT_MESSAGES.required(field);

export const validatePin = (value: string) =>
  PIN_PATTERN.test(value.trim()) ? null : CHECKOUT_MESSAGES.pin;

export const validatePhone = (value: string) =>
  MOBILE_PATTERN.test(normaliseMobile(value)) ? null : CHECKOUT_MESSAGES.phone;
