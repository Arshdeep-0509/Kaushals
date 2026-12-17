import type { Image, ProductType } from '@/lib/types';

/*
 * Content pages (/pages/[handle]), shaped like Shopify's Page: title, handle, seo, updatedAt
 * and a body. Client-safe: types only.
 */

export type PageLink = { label: string; href: string };

export type FaqItem = {
  q: string;
  /** HTML, like page.body: sanitised before it is rendered. */
  a: string;
};

export type Block =
  /** HTML as Shopify's rich text editor writes it; its h2s fill "On this page". */
  | { type: 'richtext'; html: string }
  | { type: 'heading'; text: string; level: 2 | 3 }
  | { type: 'faqGroup'; title: string; items: FaqItem[] }
  /** Image beside text from lg; `reverse` puts the image on the right. */
  | { type: 'imageText'; image: Image; title: string; text: string; reverse?: boolean }
  | { type: 'quote'; text: string; cite: string }
  | { type: 'stats'; items: { label: string; value: string }[] }
  | { type: 'callout'; title: string; text: string; cta: PageLink }
  | { type: 'sizeTable'; productType: ProductType }
  /** Numbered instructions beside an illustration ("How to measure"). */
  | { type: 'steps'; title: string; image: Image; items: { title: string; text: string }[] };

export type PageTemplate = 'default' | 'faq' | 'about' | 'size-guide';

export type Page = {
  handle: string;
  title: string;
  /** The part of `title` set in italics. */
  titleItalic?: string;
  eyebrow: string;
  seo: { title: string; description: string };
  template: PageTemplate;
  /** ISO timestamp, for "Last updated". */
  updatedAt: string;
  /** Wide image under the hero (about template). */
  band?: Image;
  body: Block[];
};

export type BlockOf<T extends Block['type']> = Extract<Block, { type: T }>;
