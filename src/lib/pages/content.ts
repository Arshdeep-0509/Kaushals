import { slugify } from '@/lib/listing/facets';
import { htmlToText, sanitizePageHtml } from '@/lib/sanitize-html';

import type { Block, FaqItem } from './types';

/* Prepares page content on the server: safe HTML, heading ids and the table of contents. */

export type TocEntry = { id: string; text: string };

/** A page body ready to render: richtext is sanitised and its h2s carry ids. */
export type PreparedBody = { blocks: (Block & { id?: string })[]; toc: TocEntry[] };

export function prepareBody(body: readonly Block[]): PreparedBody {
  const toc: TocEntry[] = [];
  const used = new Set<string>();
  /** "Returns & refunds" -> "returns-refunds"; a repeated heading gets "-2", "-3"… */
  const register = (text: string): string => {
    const base = slugify(text) || 'section';
    let id = base;
    for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
    used.add(id);
    toc.push({ id, text });
    return id;
  };

  const blocks = body.map((block) => {
    if (block.type === 'heading') {
      return block.level === 2 ? { ...block, id: register(block.text) } : block;
    }
    if (block.type === 'richtext') {
      const html = sanitizePageHtml(block.html).replace(
        /<h2>([\s\S]*?)<\/h2>/g,
        (_, inner: string) => `<h2 id="${register(htmlToText(inner))}">${inner}</h2>`,
      );
      return { ...block, html };
    }
    if (block.type === 'faqGroup') {
      return { ...block, items: block.items.map((i) => ({ ...i, a: sanitizePageHtml(i.a) })) };
    }
    return block;
  });
  return { blocks, toc };
}

/** Every word of the query appears in the question or its answer. Empty query: all match. */
export function matchesFaq(item: FaqItem, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = `${item.q} ${htmlToText(item.a)}`.toLowerCase();
  return words.every((word) => text.includes(word));
}
