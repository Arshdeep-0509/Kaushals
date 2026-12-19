import { expect, test } from '@playwright/test';

import { isMobile, productPanel } from '../helpers';

/* Journey 6: the states a shopper can run into. */
test.describe('edge cases', () => {
  test('a sold-out size offers Notify me', async ({ page }, info) => {
    await page.goto('/products/kurti-ivory-chanderi-01');
    await page.waitForLoadState('networkidle');
    await productPanel(page)
      .getByRole('radiogroup', { name: /size/i })
      .getByRole('radio', { name: 'XS, sold out' })
      .click();
    const scope = isMobile(info.project.name)
      ? page.getByRole('dialog', { name: 'Notify me' })
      : productPanel(page);
    await scope.getByLabel('Email for restock alert').fill('ananya@example.com');
    await scope.getByRole('button', { name: 'Notify me' }).click();
    await expect(
      scope.getByText(/We’ll email you|You’re on the list|We'll email/i).first(),
    ).toBeVisible();
  });

  test('no filter matches: remove the suggested filter', async ({ page }) => {
    await page.goto('/shop/kurti?colour=black&fabric=cotton&size=xxl');
    await expect(
      page.getByRole('heading', { name: 'No pieces match these filters' }),
    ).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Remove Black', exact: true }).click();
    await expect(page).toHaveURL(/\/shop\/kurti\?fabric=cotton&size=xxl$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('5 pieces');
  });

  test('an unknown product shows the product not-found page', async ({ page }) => {
    await page.goto('/products/does-not-exist');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'This piece is no longer available',
    );
    // Every robots tag (the streamed not-found metadata adds one) says noindex.
    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((els) => els.map((el) => el.getAttribute('content') ?? ''));
    expect(robots.length).toBeGreaterThan(0);
    expect(robots.every((content) => content.includes('noindex'))).toBe(true);
  });

  test('going offline shows the banner', async ({ page, context }) => {
    await page.goto('/shop/kurti');
    await page.waitForLoadState('networkidle');
    await context.setOffline(true);
    await expect(page.getByText('You’re offline — some actions may not work')).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByText('You’re offline — some actions may not work')).toBeHidden();
  });
});
