/**
 * QA audit: responsive checks, screenshots and axe on a running server.
 *   pnpm build && pnpm start -p 3100
 *   node scripts/qa-audit.mjs http://localhost:3100
 * Screenshots go to qa/screens/<width>.png (git-ignored).
 */
import { mkdirSync } from 'node:fs';

import AxeBuilder from '@axe-core/playwright';
import { chromium } from '@playwright/test';

const BASE = process.argv[2] ?? 'http://localhost:3100';
const WIDTHS = [360, 390, 414, 768, 834, 1024, 1280, 1440, 1920];
mkdirSync('qa/screens', { recursive: true });

async function scrollThrough(page) {
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 350) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
}

const browser = await chromium.launch();
const report = [];

for (const width of WIDTHS) {
  const mobile = width < 768;
  const ctx = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 900 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const headerBefore = await page.evaluate(
    () => document.querySelector('header')?.getBoundingClientRect().height,
  );
  await scrollThrough(page);
  const result = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const issues = [];
    if (document.documentElement.scrollWidth > vw)
      issues.push(`overflow ${document.documentElement.scrollWidth}>${vw}`);

    // Hero text vs controls / header overlap
    const hero = document.querySelector('section[aria-label="Featured collections"]');
    const h1 = hero?.querySelector('h1')?.getBoundingClientRect();
    const header = document.querySelector('header')?.getBoundingClientRect();
    if (h1 && header && h1.top < header.bottom)
      issues.push(`hero h1 under header (${Math.round(h1.top)} < ${Math.round(header.bottom)})`);

    // Rails: can the last item scroll fully into view?
    for (const ul of document.querySelectorAll('ul')) {
      const cs = getComputedStyle(ul);
      if (cs.overflowX !== 'auto' || ul.offsetParent === null || ul.scrollWidth <= ul.clientWidth)
        continue;
      ul.scrollLeft = ul.scrollWidth;
      const last = ul.lastElementChild?.getBoundingClientRect();
      const box = ul.getBoundingClientRect();
      if (last && last.right > box.right + 1)
        issues.push(
          `rail "${ul.getAttribute('aria-label') ?? ul.className.slice(0, 30)}" last item cut by ${Math.round(last.right - box.right)}px`,
        );
      ul.scrollLeft = 0;
    }

    // Grids: uneven card heights within a row
    for (const grid of document.querySelectorAll('ul.grid')) {
      if (grid.offsetParent === null) continue;
      const rows = new Map();
      for (const li of grid.children) {
        if (li.offsetParent === null) continue;
        const r = li.getBoundingClientRect();
        const key = Math.round(r.top);
        rows.set(key, [...(rows.get(key) ?? []), Math.round(r.height)]);
      }
      for (const heights of rows.values()) {
        if (Math.max(...heights) - Math.min(...heights) > 1)
          issues.push(
            `grid "${grid.getAttribute('aria-label') ?? ''}" uneven row ${heights.join('/')}`,
          );
      }
    }
    return issues;
  });
  const headerAfter = await page.evaluate(
    () => document.querySelector('header')?.getBoundingClientRect().height,
  );
  if (Math.round(headerBefore) !== Math.round(headerAfter))
    result.push(`header height ${headerBefore}→${headerAfter}`);
  await page.screenshot({ path: `qa/screens/${width}.png`, fullPage: true });
  report.push({ width, issues: result });
  await ctx.close();
}

// Landscape phone
{
  const ctx = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const r = await page.evaluate(() => {
    const hero = document
      .querySelector('section[aria-label="Featured collections"]')
      .getBoundingClientRect();
    const cta = [...document.querySelectorAll('section[aria-label="Featured collections"] a')]
      .find((a) => a.offsetParent && /shop the collection/i.test(a.textContent))
      ?.getBoundingClientRect();
    const h1 = document.querySelector('h1').getBoundingClientRect();
    const header = document.querySelector('header').getBoundingClientRect();
    return {
      heroHeight: Math.round(hero.height),
      ctaBottom: cta ? Math.round(cta.bottom) : null,
      viewport: innerHeight,
      h1Top: Math.round(h1.top),
      headerBottom: Math.round(header.bottom),
    };
  });
  const issues = [];
  if (r.ctaBottom === null || r.ctaBottom > r.viewport)
    issues.push(`CTA not visible (bottom ${r.ctaBottom} > ${r.viewport})`);
  if (r.h1Top < r.headerBottom) issues.push(`h1 under header (${r.h1Top} < ${r.headerBottom})`);
  report.push({ width: '844x390 landscape', issues, ...r });
  await page.screenshot({ path: 'qa/screens/844x390-landscape.png' });
  await ctx.close();
}

// axe
for (const path of ['/', '/styleguide']) {
  for (const width of [390, 1440]) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await scrollThrough(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    report.push({
      axe: `${path} @${width}`,
      violations: violations.map(
        (v) =>
          `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes
            .slice(0, 2)
            .map((n) => n.target.join(' '))
            .join(' | ')}`,
      ),
    });
    await ctx.close();
  }
}

await browser.close();
console.log(JSON.stringify(report, null, 1));
