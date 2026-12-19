import { expect, test, type Page } from '@playwright/test';

/*
 * Analytics layer: events reach window.dataLayer (and the ?debug=analytics overlay) only
 * with analytics consent. An init script records every dataLayer push in sessionStorage,
 * so the log survives full page loads.
 */

const consentCookie = (analytics: boolean) => ({
  name: 'kaushals_consent',
  value: encodeURIComponent(
    JSON.stringify({
      v: 1,
      necessary: true,
      analytics,
      marketing: false,
      at: '2026-01-01T00:00:00.000Z',
    }),
  ),
  domain: 'localhost',
  path: '/',
  expires: -1,
  httpOnly: false,
  secure: false,
  sameSite: 'Lax' as const,
});

async function recordDataLayer(page: Page) {
  await page.addInitScript(() => {
    const KEY = 'test:data-layer';
    const layer: Record<string, unknown>[] = [];
    const push = layer.push.bind(layer);
    layer.push = (...entries: Record<string, unknown>[]) => {
      const log = JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as string[];
      for (const entry of entries) if (typeof entry.event === 'string') log.push(entry.event);
      sessionStorage.setItem(KEY, JSON.stringify(log));
      return push(...entries);
    };
    (window as unknown as { dataLayer: unknown }).dataLayer = layer;
  });
}

const events = (page: Page) =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem('test:data-layer') ?? '[]') as string[]);

const overlay = (page: Page) => page.getByRole('complementary', { name: 'Analytics debug' });

async function browseAndAdd(page: Page) {
  await page.goto('/shop/kurti?debug=analytics');
  await page.waitForLoadState('networkidle');
  const card = page.getByRole('region', { name: 'Kurti products' }).locator('ul.grid > li').first();
  await card.getByRole('link').first().click();
  await page.waitForURL('**/products/**');

  const panel = page.getByRole('region', { name: 'Product details' });
  await panel
    .getByRole('radiogroup', { name: /size/i })
    .getByRole('radio', { disabled: false })
    .first()
    .click();
  const add = panel.getByRole('button', { name: /^Add to bag$/i });
  await add.scrollIntoViewIfNeeded();
  await add.click();
}

test.describe('with analytics consent', () => {
  test.use({ storageState: { cookies: [consentCookie(true)], origins: [] } });

  test('browse → add to bag → checkout preview sends the expected events', async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'desktop', 'One full flow is enough (the drawer is md+)');
    await recordDataLayer(page);
    await browseAndAdd(page);

    // The bag drawer opens on desktop; check out from it.
    const drawer = page.getByRole('dialog', { name: /Your Bag/ });
    await expect(drawer).toBeVisible();
    await drawer.getByRole('button', { name: /checkout/i }).click();
    await page.waitForURL('**/checkout');

    await expect
      .poll(() => events(page))
      .toEqual(
        expect.arrayContaining([
          'page_view',
          'view_item_list',
          'select_item',
          'view_item',
          'add_to_cart',
          'view_cart',
          'begin_checkout',
        ]),
      );

    // The overlay (client navigations kept it) lists them too, newest first.
    await expect(overlay(page)).toContainText('consent on');
    for (const name of ['begin_checkout', 'view_cart', 'add_to_cart', 'view_item', 'select_item']) {
      await expect(overlay(page).locator(`li[data-event="${name}"]`).first()).toBeAttached();
    }

    // GA4 ecommerce shape.
    const addToCart = await page.evaluate(() =>
      (window.dataLayer ?? []).find((e) => e.event === 'add_to_cart'),
    );
    expect(addToCart).toMatchObject({
      ecommerce: {
        currency: 'INR',
        items: [expect.objectContaining({ item_id: expect.any(String), quantity: 1 })],
      },
    });
  });

  test('search, filters and the wishlist', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Desktop sidebar filters');
    await recordDataLayer(page);
    await page.goto('/shop/kurti');
    await page.waitForLoadState('networkidle');

    await page
      .getByRole('region', { name: 'Kurti products' })
      .getByRole('button', { name: 'Add to wishlist' })
      .first()
      .click();
    await page
      .getByRole('complementary', { name: /filter/i })
      .getByRole('checkbox', { name: /Ivory/ })
      .click();
    await expect(page).toHaveURL(/\?colour=ivory$/);

    await page.goto('/search');
    await page.getByRole('search').getByRole('searchbox').fill('silk');
    await page.getByRole('search').getByRole('searchbox').press('Enter');
    await page.waitForURL('**/search?q=silk');

    await expect
      .poll(() => events(page))
      .toEqual(expect.arrayContaining(['add_to_wishlist', 'filter_applied', 'search']));
  });
});

test.describe('without analytics consent', () => {
  // The default stored choice (playwright.config.ts) is "only necessary".
  test('nothing is sent', async ({ page }) => {
    await recordDataLayer(page);
    await browseAndAdd(page);
    await page.waitForTimeout(1_000);
    expect(await events(page)).toEqual([]);
    // md+: the bag drawer is modal and hides the page (and the overlay) from assistive tech.
    await page.keyboard.press('Escape');
    await expect(overlay(page)).toContainText('consent off');
    await expect(overlay(page)).toContainText('No events yet.');
  });
});
