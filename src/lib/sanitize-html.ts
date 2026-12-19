/*
 * Minimal allow-list HTML sanitisers for content from Shopify. They drop every attribute
 * (except a checked href on page links), remove script/style/template/iframe blocks with
 * their content, and strip any other tag (keeping its text).
 * Server-side only by convention: run them before passing HTML to the client.
 */

const INLINE_AND_LISTS = ['p', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'br'];
const DROP_WITH_CONTENT =
  /<(script|style|template|iframe|object|embed|noscript)\b[\s\S]*?<\/\1\s*>/gi;
const TAG = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g;
const COMMENT = /<!--[\s\S]*?-->/g;

/** On this site, web, mail and phone links. Never "javascript:", and never "//host". */
const SAFE_HREF = /^(?:https?:\/\/|mailto:|tel:|\/(?![/\\])|#)[^\s"'<>\\]*$/i;

/** The link's opening tag with only a safe href (and rel for other sites), else "". */
function linkTag(tag: string): string {
  const match = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag);
  const href = (match?.[1] ?? match?.[2] ?? '').trim();
  if (!SAFE_HREF.test(href)) return '<a>';
  return /^https?:/i.test(href) ? `<a href="${href}" rel="noopener">` : `<a href="${href}">`;
}

function sanitize(html: string, tags: readonly string[]): string {
  const allowed = new Set(tags);
  // Any stray "<" left (e.g. "<img" without ">") must not start markup.
  const stray = new RegExp(
    `<(?!/?(?:${tags.join('|')})>${allowed.has('a') ? '|a href="[^"<>]*"(?: rel="noopener")?>' : ''})`,
    'g',
  );
  return html
    .replace(COMMENT, '')
    .replace(DROP_WITH_CONTENT, '')
    .replace(TAG, (tag, name: string) => {
      const lower = name.toLowerCase();
      if (!allowed.has(lower)) return '';
      if (lower === 'br') return '<br>';
      if (tag.startsWith('</')) return `</${lower}>`;
      return lower === 'a' ? linkTag(tag) : `<${lower}>`;
    })
    .replace(stray, '&lt;');
}

/** Product descriptions (Shopify descriptionHtml): text and lists, no links. */
export const sanitizeHtml = (html: string): string => sanitize(html, INLINE_AND_LISTS);

/** Content pages and FAQ answers (Shopify page.body): also h2, h3 and links. */
export const sanitizePageHtml = (html: string): string =>
  sanitize(html, [...INLINE_AND_LISTS, 'h2', 'h3', 'a']);

/** Text only, for search and excerpts. Understands the entities editors commonly write. */
export function htmlToText(html: string): string {
  const entities: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&nbsp;': ' ',
  };
  return html
    .replace(TAG, ' ')
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (entity) => entities[entity] ?? entity)
    .replace(/\s+/g, ' ')
    .trim();
}
