import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { settled } from './helpers';

/*
 * Site-wide QA (docs/QA.md): no sideways scroll at any width from 360 to 1920 or on a
 * landscape phone, and no serious or critical axe violations on any public route.
 * Signed-in pages: tests/account.spec.ts.
 */

const ROUTES = [
  '/',
  '/shop',
  '/shop/kurti',
  '/shop/kurti?colour=ivory&size=m',
  '/products/kurti-ivory-chanderi-01',
  '/search',
  '/search?q=silk',
  '/search?q=qqqq',
  '/cart',
  '/wishlist',
  '/pages/about',
  '/pages/faq',
  '/pages/size-guide',
  '/pages/shipping',
  '/pages/contact',
  '/account/login',
  '/this-page-does-not-exist',
  '/products/does-not-exist',
];

async function overflow(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const wide = [...document.querySelectorAll('body *')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        // Rails and scrollers clip their own overflow; only page-level spill counts.
        return (
          r.width > 0 && r.right > doc.clientWidth + 1 && getComputedStyle(el).position !== 'fixed'
        );
      })
      .filter(
        (el) =>
          !el.closest(
            '[class*="overflow-x-auto"], [class*="overflow-hidden"], [class*="overflow-clip"], [data-slot="carousel-content"]',
          ),
      )
      .slice(0, 3)
      .map((el) => `${el.tagName}.${String(el.className).slice(0, 60)}`);
    return { scroll: doc.scrollWidth - doc.clientWidth, wide };
  });
}

test.describe('layout at every width', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'desktop', 'The viewport sweep runs once');
  });
  test.slow();

  for (const width of [360, 414, 768, 1024, 1280, 1920]) {
    test(`no sideways scroll at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const problems: string[] = [];
      for (const route of ROUTES) {
        await page.goto(route);
        await page.waitForLoadState('networkidle');
        const { scroll, wide } = await overflow(page);
        if (scroll > 0) problems.push(`${route}: +${scroll}px (${wide.join(', ')})`);
      }
      expect(problems).toEqual([]);
    });
  }

  test('landscape phone (844×390): hero CTA, gallery and sheets fit', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect((await overflow(page)).scroll).toBe(0);
    const cta = page
      .getByRole('region', { name: /carousel|Featured/i })
      .getByRole('link')
      .first();
    const box = await cta.boundingBox();
    if (box) expect(box.y + box.height).toBeLessThanOrEqual(390);

    await page.goto('/products/kurti-ivory-chanderi-01');
    await page.waitForLoadState('networkidle');
    expect((await overflow(page)).scroll).toBe(0);
    await page
      .getByRole('button', { name: /Size guide/i })
      .first()
      .click();
    const guide = page.getByRole('dialog', { name: 'Size Guide' });
    await expect(guide).toBeVisible();
    const sheet = (await guide.boundingBox())!;
    expect(sheet.y).toBeGreaterThanOrEqual(0);
    expect(sheet.y + sheet.height).toBeLessThanOrEqual(390 + 1);
  });
});

test.describe('accessibility on every route', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name === 'tablet', 'Mobile and desktop');
  });
  test.slow();

  test('axe: no serious or critical violations', async ({ page }) => {
    const found: string[] = [];
    for (const route of ROUTES) {
      await page.goto(route);
      await settled(page);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      for (const v of violations) {
        if (v.impact === 'serious' || v.impact === 'critical') {
          found.push(`${route} ${v.id} (${v.impact}): ${v.nodes[0]?.target}`);
        }
      }
    }
    expect(found).toEqual([]);
  });
});
