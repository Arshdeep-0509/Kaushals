import { expect, test } from '@playwright/test';

import { isMobile } from '../helpers';

/* Journey 2: search overlay -> "lehnga" -> results -> a product -> back restores the search. */
test('search, open a result, come back', async ({ page }, info) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  if (isMobile(info.project.name)) {
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Search' })
      .click();
  } else {
    await page.getByRole('banner').getByRole('link', { name: 'Search' }).click();
  }
  const overlay = page.getByRole('dialog', { name: 'Search' });
  const input = overlay.getByRole('combobox', { name: 'Search products' });
  await expect(input).toBeFocused();
  await input.fill('lehnga');
  await expect(
    overlay.getByRole('listbox', { name: 'Products' }).getByRole('option').first(),
  ).toBeVisible();
  await input.press('Enter');

  await expect(page).toHaveURL(/\/search\?q=lehnga$/);
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toContainText('Results for “lehnga”');
  await page.waitForLoadState('networkidle');

  const results = page.getByRole('region', { name: /products$/ });
  const first = results.locator('ul.grid > li').first();
  const title = (await first.getByRole('heading').textContent())?.trim();
  await first.getByRole('link').first().click();
  await page.waitForURL(/\/products\//);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(title ?? '');

  await page.goBack();
  await expect(page).toHaveURL(/\/search\?q=lehnga$/);
  await expect(heading).toContainText('Results for “lehnga”');
  await expect(page.getByRole('search').getByRole('searchbox')).toHaveValue('lehnga');
  await expect(results.locator('ul.grid > li').first()).toBeVisible();
});
