import { describe, expect, it } from 'vitest';

import { sanitizeHtml } from './sanitize-html';

describe('sanitizeHtml', () => {
  it('keeps the allowed tags without attributes', () => {
    expect(sanitizeHtml('<p class="x" onclick="evil()">Hi <strong>there</strong><br/></p>')).toBe(
      '<p>Hi <strong>there</strong><br></p>',
    );
    expect(sanitizeHtml('<ul><li>One</li><li><em>Two</em></li></ul>')).toBe(
      '<ul><li>One</li><li><em>Two</em></li></ul>',
    );
  });

  it('drops scripts, styles and unknown tags', () => {
    expect(sanitizeHtml('<p>a</p><script>alert(1)</script><style>p{}</style>')).toBe('<p>a</p>');
    expect(sanitizeHtml('<div><a href="javascript:x">link</a> <img src=x onerror=y></div>')).toBe(
      'link ',
    );
    expect(sanitizeHtml('<!-- note --><p>ok</p>')).toBe('<p>ok</p>');
  });

  it('neutralises stray angle brackets', () => {
    expect(sanitizeHtml('<p>1 < 2</p>')).toBe('<p>1 &lt; 2</p>');
    expect(sanitizeHtml('<img src=x onerror=alert(1)')).toBe('&lt;img src=x onerror=alert(1)');
  });
});
