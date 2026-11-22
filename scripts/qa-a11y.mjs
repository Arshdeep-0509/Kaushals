/**
 * Touch-target scan and keyboard walkthrough for a running server.
 *   node scripts/qa-a11y.mjs http://localhost:3100
 */
import { chromium, devices } from '@playwright/test';

const BASE = process.argv[2] ?? 'http://localhost:3100';
const browser = await chromium.launch();

// 1 · Touch targets (< 44px) on a phone, excluding links inside running text.
{
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  for (const path of ['/', '/this-page-does-not-exist']) {
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    const small = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll(
        'a[href], button, input, select, textarea, summary, [role="button"], [tabindex="0"]',
      )) {
        if (!(el instanceof HTMLElement) || el.offsetParent === null) continue;
        if (el.closest('p') && el.tagName === 'A') continue; // inline text link
        const r = el.getBoundingClientRect();
        // Hit area can be extended by an ::after pseudo-element.
        const after = getComputedStyle(el, '::after');
        const extended = after.content !== 'none' && after.position === 'absolute';
        if ((r.width < 44 || r.height < 44) && !extended) {
          out.push(
            `${Math.round(r.width)}x${Math.round(r.height)} ${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}"`,
          );
        }
      }
      return [...new Set(out)];
    });
    console.log(`touch targets < 44px on ${path} (${small.length}):`);
    for (const s of small) console.log('  ', s);
  }
  await ctx.close();
}

// 2 · Keyboard walkthrough
for (const [name, opts] of [
  ['desktop 1440', { viewport: { width: 1440, height: 900 } }],
  ['mobile 390', { ...devices['iPhone 13'] }],
]) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  const stops = [];
  for (let i = 0; i < 140; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const section =
        el.closest('section')?.getAttribute('aria-label') ||
        el.closest('section')?.querySelector('h1,h2')?.textContent ||
        (el.closest('header') ? 'Header' : '') ||
        (el.closest('footer') ? 'Footer' : '') ||
        el.closest('nav')?.getAttribute('aria-label') ||
        (el.closest('[aria-label="Announcements"]') ? 'Announcements' : '') ||
        '';
      const label = (
        el.getAttribute('aria-label') ||
        el.textContent ||
        el.getAttribute('placeholder') ||
        ''
      )
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, 40);
      const cs = getComputedStyle(el);
      const ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
      return { section: section.trim().slice(0, 28), label, tag: el.tagName.toLowerCase(), ring };
    });
    if (!info) break;
    const key = `${info.section}|${info.label}`;
    if (stops.length && stops[0].key === key) break; // wrapped around
    stops.push({ key, ...info });
  }
  console.log(
    `\nkeyboard order, ${name} (${stops.length} stops; missing focus ring: ${stops.filter((s) => !s.ring).length})`,
  );
  let current = '';
  for (const s of stops) {
    if (s.section !== current) {
      current = s.section;
      console.log(`  [${current || 'page'}]`);
    }
    console.log(`     ${s.tag} ${s.label}${s.ring ? '' : '  (NO RING)'}`);
  }
  await ctx.close();
}
await browser.close();
