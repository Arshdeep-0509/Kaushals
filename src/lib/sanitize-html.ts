/*
 * Minimal HTML sanitiser for product descriptions (Shopify descriptionHtml). Keeps only
 * p, ul, ol, li, strong, em, b, i and br, drops every attribute, removes script/style/
 * template/iframe blocks with their content, and strips any other tag (keeping its text).
 * Server-side only by convention: run it before passing HTML to the client.
 */

const ALLOWED = new Set(['p', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'br']);
const DROP_WITH_CONTENT =
  /<(script|style|template|iframe|object|embed|noscript)\b[\s\S]*?<\/\1\s*>/gi;
const TAG = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g;
const COMMENT = /<!--[\s\S]*?-->/g;

export function sanitizeHtml(html: string): string {
  return (
    html
      .replace(COMMENT, '')
      .replace(DROP_WITH_CONTENT, '')
      .replace(TAG, (tag, name: string) => {
        const lower = name.toLowerCase();
        if (!ALLOWED.has(lower)) return '';
        if (lower === 'br') return '<br>';
        return tag.startsWith('</') ? `</${lower}>` : `<${lower}>`;
      })
      // Any stray "<" left (e.g. "<img" without ">") must not start markup.
      .replace(/<(?![/]?(?:p|ul|ol|li|strong|em|b|i|br)>)/g, '&lt;')
  );
}
