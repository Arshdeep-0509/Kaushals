import { describe, expect, it, vi } from 'vitest';

import {
  contactJsonLd,
  contactPrefill,
  isPlaceholder,
  mailHref,
  telHref,
  todayInIndia,
  whatsappHref,
} from './contact';

vi.mock('server-only', () => ({}));
const { contactSchema } = await import('./schemas');

describe('contact links', () => {
  it('builds wa.me, tel and mailto links, also from bracketed placeholders', () => {
    expect(whatsappHref('+91 98765 43210', 'Hi & hello')).toBe(
      'https://wa.me/919876543210?text=Hi%20%26%20hello',
    );
    expect(telHref('[+91 98765 43210]')).toBe('tel:+919876543210');
    expect(mailHref('[hello@example.com]')).toBe('mailto:hello@example.com');
    expect(isPlaceholder('[X] hours')).toBe(true);
    expect(isPlaceholder('24 hours')).toBe(false);
  });
});

describe('contactPrefill', () => {
  it('takes a plausible order number and a known topic, and nothing else', () => {
    expect(contactPrefill({ order: '1234', topic: 'bridal' })).toEqual({
      order: '1234',
      topic: 'bridal',
    });
    expect(contactPrefill({ order: ['#1048', 'x'] }).order).toBe('#1048');
    expect(contactPrefill({ order: '<script>', topic: 'nope' })).toEqual({
      order: '',
      topic: undefined,
    });
  });
});

describe('contactJsonLd', () => {
  const studio = { line1: '[Address]', line2: '[City]', mapsUrl: '#' };

  it('leaves out everything that is still a placeholder', () => {
    const data = contactJsonLd('https://example.com/', {
      phone: '[+91 00000 00000]',
      email: '[hello@yourdomain]',
      hours: '[Mon–Sat]',
      studio,
    });
    expect(data).toEqual({
      '@context': 'https://schema.org',
      '@type': 'ClothingStore',
      name: "Kaushal's",
      url: 'https://example.com/pages/contact',
    });
    expect(JSON.stringify(data)).not.toContain('[');
  });

  it('includes real details', () => {
    expect(
      contactJsonLd('https://example.com', {
        phone: '+91 98765 43210',
        email: 'hi@example.com',
        hours: 'Mo-Sa 10:00-19:00',
        studio: { line1: '12 MG Road', line2: 'Bengaluru 560001', mapsUrl: 'https://maps.x/y' },
      }),
    ).toMatchObject({
      telephone: '+91 98765 43210',
      email: 'hi@example.com',
      openingHours: 'Mo-Sa 10:00-19:00',
      address: { streetAddress: '12 MG Road, Bengaluru 560001', addressCountry: 'IN' },
      hasMap: 'https://maps.x/y',
    });
  });
});

describe('contactSchema', () => {
  const base = {
    name: 'Ananya Rao',
    email: 'ananya@example.com',
    phone: '',
    orderNumber: '',
    topic: 'order',
    message: 'Where is my order? It has been a week.',
    trap: '',
    elapsed: 9000,
  };
  const bridal = { eventDate: '', budget: '', method: 'email' };
  const errors = (input: object) => {
    const result = contactSchema.safeParse({ ...base, ...input });
    return result.success ? [] : result.error.issues.map((i) => String(i.path.at(-1)));
  };

  it('accepts a minimal message and a full bridal enquiry', () => {
    expect(errors({})).toEqual([]);
    expect(
      errors({
        topic: 'bridal',
        phone: '+91 98765 43210',
        bridal: { eventDate: '2099-01-31', budget: 'Not sure yet', method: 'whatsapp' },
      }),
    ).toEqual([]);
  });

  it('rejects each bad field', () => {
    expect(errors({ name: '  ' })).toEqual(['name']);
    expect(errors({ email: 'nope' })).toEqual(['email']);
    expect(errors({ phone: '123' })).toEqual(['phone']);
    expect(errors({ orderNumber: '<b>' })).toEqual(['orderNumber']);
    expect(errors({ topic: 'spam' })).toEqual(['topic']);
    expect(errors({ message: 'Too short' })).toEqual(['message']);
    expect(errors({ message: 'x'.repeat(2001) })).toEqual(['message']);
    expect(errors({ bridal: { ...bridal, eventDate: '2020-01-01' } })).toEqual(['eventDate']);
    expect(errors({ bridal: { ...bridal, eventDate: 'soon' } })).toEqual(['eventDate']);
    expect(errors({ bridal: { ...bridal, budget: 'Loads' } })).toEqual(['budget']);
  });

  it('asks for a phone number when that is how to reach them', () => {
    expect(errors({ topic: 'bridal', bridal: { ...bridal, method: 'call' } })).toEqual(['phone']);
  });

  it('counts days in India', () => {
    expect(todayInIndia(new Date('2026-12-17T20:00:00Z'))).toBe('2026-12-18');
  });
});
