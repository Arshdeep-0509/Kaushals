'use server';

import { MIN_FILL_MS, type ContactMethod, type ContactTopic } from '@/lib/contact';
import { env } from '@/lib/env';
import { contactSchema } from '@/lib/schemas';

export type ContactInput = {
  name: string;
  email: string;
  phone: string;
  orderNumber: string;
  topic: ContactTopic;
  message: string;
  /** Only with the bridal topic. */
  bridal?: { eventDate: string; budget: string; method: ContactMethod };
  /** Honeypot: people never see this field, so anything in it came from a script. */
  trap: string;
  /** How long the form was open, in ms. */
  elapsed: number;
};

export type ContactResult =
  { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const DELAY_MS = 800;

/**
 * Contact form (mock): validates, waits, and says yes. Nothing is delivered yet.
 *
 * TODO(shopify): send it on, either to Shopify Inbox / the shop's contact form endpoint
 * (POST /contact with form_type=contact) or through an email service such as Resend. Until
 * then the form refuses to pretend outside mock mode, so no message is silently lost.
 */
export async function sendContactMessage(input: ContactInput): Promise<ContactResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      // "bridal.eventDate" -> "eventDate": the form's own field names.
      fieldErrors[String(issue.path.at(-1) ?? 'form')] ??= issue.message;
    }
    return { ok: false, error: 'Please check the highlighted fields.', fieldErrors };
  }
  const { trap, elapsed, ...message } = parsed.data;

  // Let a script think it worked, so it does not try something else.
  if (trap) return { ok: true };
  // The form itself waits this long, so only something bypassing it gets here.
  if (elapsed < MIN_FILL_MS) return { ok: false, error: 'Please wait a moment and try again.' };

  if (!env.USE_MOCK_DATA) {
    return { ok: false, error: 'Messages cannot be sent from here yet.' };
  }
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
  // Personal details stay out of production logs.
  if (process.env.NODE_ENV === 'development') console.info('[contact] message', message);
  return { ok: true };
}
