import { describe, expect, it } from 'vitest';

import { INFO_PAGES } from '@/lib/constants';
import { htmlToText, sanitizePageHtml } from '@/lib/sanitize-html';

import { matchesFaq, prepareBody } from './content';

describe('sanitizePageHtml', () => {
  it('keeps headings, lists and safe links, dropping every other attribute', () => {
    expect(
      sanitizePageHtml(
        '<h2 class="x" onclick="evil()">Hi</h2><p style="x">See <a class="y" href="/pages/faq" onmouseover="evil()">FAQ</a></p>',
      ),
    ).toBe('<h2>Hi</h2><p>See <a href="/pages/faq">FAQ</a></p>');
    expect(sanitizePageHtml("<a href='https://example.com/a?b=1&amp;c=2'>x</a>")).toBe(
      '<a href="https://example.com/a?b=1&amp;c=2" rel="noopener">x</a>',
    );
    expect(sanitizePageHtml('<a href="mailto:hi@example.com">x</a><a href="#top">y</a>')).toBe(
      '<a href="mailto:hi@example.com">x</a><a href="#top">y</a>',
    );
  });

  it.each([
    'javascript:alert(1)',
    ' JaVaScRiPt:alert(1)',
    'java&#115;cript:alert(1)',
    'data:text/html,x',
    '//evil.example',
    '/\\evil.example',
    'vbscript:x',
  ])('drops the unsafe href %j', (href) => {
    expect(sanitizePageHtml(`<a href="${href}">x</a>`)).toBe('<a>x</a>');
  });

  it('cannot be broken out of with quotes, stray brackets or nested tags', () => {
    for (const html of [
      `<a href='/x" onmouseover="evil()'>x</a>`,
      '<a href="/x" <img src=x onerror=evil()>>x</a>',
      '<img src=x onerror=evil()',
      '<scr<script>x</script>ipt>evil()</script>',
      '<svg onload=evil()><p>ok</p></svg>',
      '<h2 id="x"><iframe src="//evil"></iframe>t</h2>',
      '<a href="/ok"onclick=evil()',
    ]) {
      const tags = sanitizePageHtml(html).match(/<[^>]*>?/g) ?? [];
      for (const tag of tags) {
        expect(tag).toMatch(/^<(?:\/?[a-z0-9]+|a href="[^"<>]*"(?: rel="noopener")?)>$/);
        expect(tag).not.toMatch(/evil|script|img|svg|iframe/i);
      }
    }
  });
});

describe('prepareBody', () => {
  it('gives every h2 an id and lists it, from rich text and heading blocks alike', () => {
    const { blocks, toc } = prepareBody([
      { type: 'richtext', html: '<p>Intro</p><h2>Returns &amp; refunds</h2><h3>Sub</h3>' },
      { type: 'heading', text: 'Returns & refunds', level: 2 },
      { type: 'heading', text: 'Small', level: 3 },
    ]);
    expect(toc).toEqual([
      { id: 'returns-refunds', text: 'Returns & refunds' },
      { id: 'returns-refunds-2', text: 'Returns & refunds' },
    ]);
    expect(blocks[0]).toMatchObject({
      html: '<p>Intro</p><h2 id="returns-refunds">Returns &amp; refunds</h2><h3>Sub</h3>',
    });
    expect(blocks[1]).toMatchObject({ id: 'returns-refunds-2' });
    expect(blocks[2]).not.toHaveProperty('id');
  });
});

describe('matchesFaq', () => {
  const item = { q: 'How should I care for silk?', a: '<p>Dry clean <a href="/x">only</a></p>' };

  it('matches every word in the question or answer, not the markup', () => {
    expect(matchesFaq(item, '')).toBe(true);
    expect(matchesFaq(item, '  SILK clean ')).toBe(true);
    expect(matchesFaq(item, 'silk wash')).toBe(false);
    expect(matchesFaq(item, 'href')).toBe(false);
    expect(htmlToText(item.a)).toBe('Dry clean only');
  });
});

describe('info pages', () => {
  it('lists each handle once and leaves contact to its own route', () => {
    const handles: string[] = INFO_PAGES.map((p) => p.handle);
    expect(new Set(handles).size).toBe(handles.length);
    expect(handles).not.toContain('contact');
  });
});
