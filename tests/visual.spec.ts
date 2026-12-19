import { expect, test, type Page } from '@playwright/test';

import { settled, signIn } from './helpers';

/*
 * Visual baselines (tests/visual.spec.ts-snapshots/), one per page and project: the first
 * screenful at the project's viewport. Reduced motion keeps carousels and reveals still.
 * After an intended design change: pnpm test:e2e tests/visual.spec.ts --update-snapshots
 */

const PAGES: [name: string, path: string][] = [
  ['home', '/'],
  ['listing', '/shop/kurti'],
  ['product', '/products/kurti-ivory-chanderi-01'],
  ['cart', '/cart'],
  ['wishlist', '/wishlist'],
  ['search', '/search?q=silk'],
  ['faq', '/pages/faq'],
  ['contact', '/pages/contact'],
  ['not-found', '/this-page-does-not-exist'],
];

async function snap(page: Page, name: string) {
  await settled(page);
  // Fonts and images in place, reveals finished.
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  await expect(page).toHaveScreenshot(`${name}.png`, {
    threshold: 0.2,
    maxDiffPixelRatio: 0.01,
    animations: 'disabled',
    caret: 'hide',
    // The signed-in email is unique per run.
    mask: [page.getByText(/@example\.com/)],
  });
}

test.describe('visual snapshots', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });

  for (const [name, path] of PAGES) {
    test(name, async ({ page }) => {
      await page.goto(path);
      await snap(page, name);
    });
  }

  test('account overview and order detail', async ({ page }) => {
    await signIn(page, 'ananya', '/account');
    await snap(page, 'account-overview');
    await page.goto('/account/orders/mock-1047');
    await snap(page, 'order-detail');
  });
});
