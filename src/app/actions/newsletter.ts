'use server';

import { newsletterSchema } from '@/lib/schemas';

export type NewsletterResult = { ok: true } | { ok: false; error: string };

/** Masks an email for logs: "ananya@example.com" → "a***@example.com". */
function mask(email: string) {
  const [user = '', domain = ''] = email.split('@');
  return `${user.slice(0, 1)}***@${domain}`;
}

/**
 * Newsletter signup (stub). Validates on the server, waits 600ms to mimic a network call,
 * logs a masked address and succeeds. Shopify customer marketing consent replaces this.
 */
export async function subscribeToNewsletter(email: string): Promise<NewsletterResult> {
  const parsed = newsletterSchema.safeParse({ email });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Enter a valid email address.' };
  }

  await new Promise((resolve) => setTimeout(resolve, 600));
  if (process.env.NODE_ENV === 'development') {
    console.info('[newsletter] subscribed', mask(parsed.data.email));
  }
  return { ok: true };
}
