import type { ClothingStore, WithContext } from 'schema-dts';

import { CONTACT, ROUTES, SITE_NAME } from '@/lib/constants';

/*
 * Everything derived from CONTACT (lib/constants): links, form options, structured data.
 * Client-safe. Values still in [brackets] are placeholders: links are built from them too,
 * so each becomes right as soon as the real value is typed in.
 */

export type ContactDetails = typeof CONTACT;

export const isPlaceholder = (value: string) => value.includes('[') || value.trim() === '';
const bare = (value: string) => value.replace(/[[\]]/g, '').trim();
const digits = (value: string) => value.replace(/\D/g, '');

const GREETING = `Hello ${SITE_NAME}, I have a question.`;

/** https://wa.me/<digits>?text=<greeting> */
export const whatsappHref = (number: string, text = GREETING) =>
  `https://wa.me/${digits(number)}?text=${encodeURIComponent(text)}`;
/** tel:+919876543210 */
export const telHref = (number: string) => `tel:+${digits(number)}`;
export const mailHref = (address: string) => `mailto:${bare(address)}`;

export const CONTACT_LINKS = {
  whatsapp: whatsappHref(CONTACT.whatsapp),
  phone: telHref(CONTACT.phone),
  email: mailHref(CONTACT.email),
} as const;

/* ------------------------------------------------------------------------ Form */

export const CONTACT_TOPICS = [
  { value: 'order', label: 'Order & delivery' },
  { value: 'returns', label: 'Returns & exchanges' },
  { value: 'sizing', label: 'Sizing help' },
  { value: 'bridal', label: 'Custom / bridal enquiry' },
  { value: 'other', label: 'Something else' },
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number]['value'];

export const BUDGET_RANGES = [
  'Under ₹ 25,000',
  '₹ 25,000 – ₹ 50,000',
  '₹ 50,000 – ₹ 1,00,000',
  'Over ₹ 1,00,000',
  'Not sure yet',
] as const;

export const CONTACT_METHODS = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
] as const;

export type ContactMethod = (typeof CONTACT_METHODS)[number]['value'];

export const MESSAGE_MIN = 20;
export const MESSAGE_MAX = 2000;
/** People take longer than this to write to us; scripts do not. */
export const MIN_FILL_MS = 3000;

export const CONTACT_MESSAGES = {
  name: 'Enter your full name.',
  order: 'Enter the order number from your email, like #1048.',
  message: `Write at least ${MESSAGE_MIN} characters, so we can help.`,
  messageLong: `Keep it under ${MESSAGE_MAX} characters.`,
  date: 'Choose a date from today onwards.',
  phoneNeeded: 'Add a phone number so we can reach you that way.',
} as const;

/** "#1048", "1048" or a Shopify-style name; nothing that could not be one. */
export const ORDER_NUMBER = /^#?[A-Za-z0-9-]{1,20}$/;

/** Today in India as "YYYY-MM-DD", the format of <input type="date">. */
export const todayInIndia = (now = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);

/** Values from the link that brought someone here: ?order=1048&topic=bridal. */
export function contactPrefill(params: Record<string, string | string[] | undefined>) {
  const first = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
  const order = first(params.order);
  const topic = CONTACT_TOPICS.find((t) => t.value === first(params.topic))?.value;
  return { order: ORDER_NUMBER.test(order) ? order : '', topic };
}

/* ------------------------------------------------------------- Structured data */

/** schema.org store details. Anything still a placeholder is left out. */
export function contactJsonLd(
  siteUrl: string,
  contact: {
    phone: string;
    email: string;
    hours: string;
    studio: { line1: string; line2: string; mapsUrl: string };
  } = CONTACT,
): WithContext<ClothingStore> {
  const base = siteUrl.replace(/\/$/, '');
  const { studio } = contact;
  const address = [studio.line1, studio.line2].filter((line) => !isPlaceholder(line));
  return {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: SITE_NAME,
    url: `${base}${ROUTES.contact}`,
    ...(!isPlaceholder(contact.phone) && { telephone: contact.phone }),
    ...(!isPlaceholder(contact.email) && { email: contact.email }),
    ...(!isPlaceholder(contact.hours) && { openingHours: contact.hours }),
    ...(address.length > 0 && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: address.join(', '),
        addressCountry: 'IN',
      },
    }),
    ...(studio.mapsUrl.startsWith('http') && { hasMap: studio.mapsUrl }),
  };
}
