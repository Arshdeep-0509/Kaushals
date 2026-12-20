import { ROUTES } from '@/lib/constants';
import type { Block, Page } from '@/lib/pages/types';
import type { Image } from '@/lib/types';

/*
 * Mock content pages. Headings and search descriptions are written; all other copy is a bracketed placeholder for the
 * client to replace.
 *
 * Shopify: `page(handle:) { title body seo updatedAt }`. `body` is one HTML string, so the
 * policy pages map to a single richtext block. The richer blocks (FAQ groups, image + text,
 * stats, quotes, size tables) come from metaobjects referenced by a page metafield
 * (custom.blocks), one metaobject type per Block type.
 */

const UPDATED = '2026-11-22T06:00:00.000Z';

const image = (label: string, width: number, height: number): Image => ({
  url: null,
  alt: label,
  label,
  width,
  height,
});

const seo = (title: string, description: string) => ({ title, description });

const para = (text: string) => `<p>[${text}]</p>`;
const list = (...items: string[]) => `<ul>${items.map((i) => `<li>[${i}]</li>`).join('')}</ul>`;
/** A policy section, as the Shopify editor would save it. */
const section = (title: string, ...html: string[]) => `<h2>${title}</h2>${html.join('')}`;

const faq = (title: string, ...questions: [q: string, a: string][]): Block => ({
  type: 'faqGroup',
  title,
  items: questions.map(([q, a]) => ({ q, a })),
});

export const mockPages: Page[] = [
  {
    handle: 'about',
    title: 'Our Story',
    titleItalic: 'Story',
    eyebrow: 'About us',
    seo: seo(
      'Our story',
      "The story behind Kaushal's: indo-western womenswear, and the people and ideas behind our kurtis, lehengas and sarees.",
    ),
    template: 'about',
    updatedAt: UPDATED,
    band: image('Editorial image', 1440, 560),
    body: [
      {
        type: 'imageText',
        image: image('The beginning · 4:5', 1200, 1500),
        title: 'Where it began',
        text: '[Two or three sentences on who started Kaushal’s, where, and why.]',
      },
      {
        type: 'imageText',
        image: image('In the workshop · 4:5', 1200, 1500),
        title: 'Made by hand',
        text: '[Two or three sentences on the people and techniques behind each piece.]',
        reverse: true,
      },
      {
        type: 'quote',
        text: '[One line from the founder about what the clothes should feel like.]',
        cite: '[Founder name], founder',
      },
      {
        type: 'stats',
        items: [
          { value: '[XX]', label: 'Years of craft' },
          { value: '[XX]', label: 'Artisans we work with' },
          { value: '[XX]', label: 'Hours in a bridal lehenga' },
          { value: '[XX]', label: 'Cities we deliver to' },
        ],
      },
      {
        type: 'imageText',
        image: image('Fabric · 4:5', 1200, 1500),
        title: 'Chosen with care',
        text: '[Two or three sentences on fabrics, sourcing and quality.]',
      },
      {
        type: 'callout',
        title: 'Shop the collections',
        text: '[One line inviting shoppers to explore.]',
        cta: { label: 'Shop now', href: ROUTES.shop },
      },
    ],
  },
  {
    handle: 'craft',
    title: 'The Craft',
    titleItalic: 'Craft',
    eyebrow: 'About us',
    seo: seo(
      'The craft',
      "A closer look at the handwork and fabrics behind Kaushal's kurtis, lehengas and sarees, from zari and embroidery to chanderi and organza.",
    ),
    template: 'about',
    updatedAt: UPDATED,
    band: image('Craft image', 1440, 560),
    body: [
      {
        type: 'imageText',
        image: image('Zari · 4:5', 1200, 1500),
        title: 'Zari and embroidery',
        text: '[Two or three sentences on how the handwork is done and how long it takes.]',
      },
      {
        type: 'imageText',
        image: image('Weaving · 4:5', 1200, 1500),
        title: 'Woven, not rushed',
        text: '[Two or three sentences on the weaves: chanderi, banarasi, organza.]',
        reverse: true,
      },
      {
        type: 'quote',
        text: '[One line from an artisan about their work.]',
        cite: '[Artisan name], [craft]',
      },
      {
        type: 'callout',
        title: 'Shop the collections',
        text: '[One line inviting shoppers to explore.]',
        cta: { label: 'Shop now', href: ROUTES.shop },
      },
    ],
  },
  {
    handle: 'careers',
    title: 'Careers',
    eyebrow: 'About us',
    seo: seo(
      'Careers',
      "Work with Kaushal's. Read about life at our indo-western womenswear label and how to apply.",
    ),
    template: 'default',
    updatedAt: UPDATED,
    body: [
      {
        type: 'richtext',
        html: [
          section('Working with us', para('What it is like to work at Kaushal’s.')),
          section('Open roles', para('List of open roles, or a note that there are none now.')),
          section('How to apply', para('Where to send a CV, and how soon you will hear back.')),
        ].join(''),
      },
    ],
  },
  {
    handle: 'shipping',
    title: 'Shipping',
    eyebrow: 'Help',
    seo: seo(
      'Shipping',
      "How Kaushal's delivers your order: delivery times, shipping charges and how to track your parcel.",
    ),
    template: 'default',
    updatedAt: UPDATED,
    body: [
      {
        type: 'richtext',
        html: [
          section(
            'Delivery times',
            para('Dispatch time, then delivery time for metros and the rest of India.'),
            list('Metro cities: [X–Y] business days', 'Rest of India: [X–Y] business days'),
          ),
          section('Shipping charges', para('Free shipping threshold, and the charge below it.')),
          section(
            'Tracking your order',
            `<p>[How tracking updates are sent.] You can follow any order from <a href="${ROUTES.orders}">your account</a>.</p>`,
          ),
          section('Cash on delivery', para('Where it is available, limits and any fee.')),
          section('International orders', para('Whether you ship outside India, and how to ask.')),
          section('Lost or damaged parcels', para('What to do, and by when.')),
        ].join(''),
      },
    ],
  },
  {
    handle: 'returns',
    title: 'Returns & Exchanges',
    titleItalic: 'Exchanges',
    eyebrow: 'Help',
    seo: seo(
      'Returns and exchanges',
      "How to return or exchange a Kaushal's order: what can come back, the steps to follow and how refunds are made.",
    ),
    template: 'default',
    updatedAt: UPDATED,
    body: [
      {
        type: 'richtext',
        html: [
          section('Our return window', para('How many days, counted from delivery.')),
          section(
            'What can be returned',
            para('Condition pieces must be in.'),
            list('Unworn and unwashed', 'Tags attached', 'In the original packaging'),
          ),
          section('What cannot be returned', para('Made-to-measure, final sale and so on.')),
          section(
            'How to start a return',
            `<ol><li>[Open the order in <a href="${ROUTES.orders}">your account</a>]</li><li>[Choose the pieces and the reason]</li><li>[Hand the parcel to our courier]</li></ol>`,
          ),
          section('Exchanging a size', para('How exchanges work, and what happens if sold out.')),
          section('Refunds', para('How refunds are made, and how many days they take.')),
        ].join(''),
      },
    ],
  },
  {
    handle: 'privacy',
    title: 'Privacy Policy',
    titleItalic: 'Policy',
    eyebrow: 'Legal',
    seo: seo(
      'Privacy policy',
      "How Kaushal's collects, uses and protects your personal information, and the choices you have.",
    ),
    template: 'default',
    updatedAt: UPDATED,
    body: [
      {
        type: 'richtext',
        html: [
          para('Introduction: who we are and what this policy covers. To be written by counsel.'),
          section('Information we collect', para('Details, orders, device and usage data.')),
          section('How we use it', para('Orders, support, marketing with consent, security.')),
          section('Who we share it with', para('Payment, delivery and analytics providers.')),
          section('Cookies', para('What they do, and how to change your choice.')),
          section('Your rights', para('Access, correction, deletion and withdrawing consent.')),
          section(
            'Contact us',
            `<p>[Grievance officer name and address.] Or use our <a href="${ROUTES.contact}">contact page</a>.</p>`,
          ),
        ].join(''),
      },
    ],
  },
  {
    handle: 'terms',
    title: 'Terms of Service',
    titleItalic: 'Service',
    eyebrow: 'Legal',
    seo: seo(
      'Terms of service',
      "The terms that apply when you use the Kaushal's website and place an order with us.",
    ),
    template: 'default',
    updatedAt: UPDATED,
    body: [
      {
        type: 'richtext',
        html: [
          para('Introduction: agreement to these terms. To be written by counsel.'),
          section('Using this site', para('Acceptable use and eligibility.')),
          section('Products and prices', para('Colours, availability, taxes and errors.')),
          section('Orders and payment', para('When an order is accepted, and payment methods.')),
          section('Delivery, returns and refunds', para('Summary, with links to the policies.')),
          section('Intellectual property', para('Designs, photographs and names.')),
          section('Liability', para('Limits of liability.')),
          section('Governing law', para('Courts and jurisdiction.')),
        ].join(''),
      },
    ],
  },
  {
    handle: 'faq',
    title: 'Frequently Asked Questions',
    titleItalic: 'Questions',
    eyebrow: 'Help',
    seo: seo(
      'Frequently asked questions',
      "Answers to common questions about Kaushal's orders, delivery, returns, sizing and caring for your pieces.",
    ),
    template: 'faq',
    updatedAt: UPDATED,
    body: [
      faq(
        'Orders & shipping',
        [
          'How long does delivery take?',
          `<p>[Dispatch and delivery times.] See <a href="${ROUTES.page('shipping')}">Shipping</a>.</p>`,
        ],
        ['Do you ship outside India?', '<p>[Whether you ship abroad, and how to ask.]</p>'],
        [
          'How do I track my order?',
          `<p>[How tracking works.] You can also follow it from <a href="${ROUTES.orders}">your account</a>.</p>`,
        ],
      ),
      faq(
        'Returns & exchanges',
        [
          'What is your return policy?',
          `<p>[Return window and conditions.] See <a href="${ROUTES.page('returns')}">Returns &amp; exchanges</a>.</p>`,
        ],
        ['How do I exchange a size?', '<p>[Steps to exchange a size.]</p>'],
      ),
      faq(
        'Products & care',
        [
          'How do I find my size?',
          `<p>[How to measure and choose.] See the <a href="${ROUTES.page('size-guide')}">Size guide</a>.</p>`,
        ],
        ['How should I care for silk and zari?', '<p>[Washing, drying, ironing and storing.]</p>'],
      ),
    ],
  },
  {
    handle: 'size-guide',
    title: 'Size Guide',
    titleItalic: 'Guide',
    eyebrow: 'Help',
    seo: seo(
      'Size guide',
      "Find your size at Kaushal's: kurti, lehenga and blouse measurements in inches and centimetres, and how to measure yourself.",
    ),
    template: 'size-guide',
    updatedAt: UPDATED,
    body: [
      { type: 'sizeTable', productType: 'Kurti' },
      { type: 'sizeTable', productType: 'Lehenga' },
      { type: 'sizeTable', productType: 'Saree' },
      {
        type: 'steps',
        title: 'How to measure',
        image: image('Measuring illustration · 3:4', 900, 1200),
        items: [
          { title: 'Bust', text: '[Around the fullest part, tape level and not tight.]' },
          { title: 'Waist', text: '[Around the narrowest part of your waist.]' },
          { title: 'Hip', text: '[Around the widest part of your hips, feet together.]' },
          { title: 'Length', text: '[From the shoulder down, or the waist down for a skirt.]' },
        ],
      },
    ],
  },
];
