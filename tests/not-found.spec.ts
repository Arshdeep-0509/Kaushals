import { expect, test } from '@playwright/test';

test('unknown URL shows the 404 page', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page has slipped away');
  await expect(page.getByText('404')).toBeVisible();
  // The desktop artboard has the longer line.
  await expect(
    page
      .getByText(
        /^(It may have moved\. Try a search, or explore a collection\.|The page you’re looking for may have moved\. Try a search, or explore our collections\.)$/,
      )
      .filter({ visible: true }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
  for (const name of ['Kurti', 'Lehenga', 'Saree']) {
    await expect(page.locator('#main').getByRole('link', { name, exact: true })).toBeVisible();
  }
});

test('404 search field opens the search overlay', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');
  await page
    .locator('#main')
    .getByRole('button', { name: /Search kurti, lehenga, saree/ })
    .click();
  await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible();
});

test('unknown product handle shows the product not-found page', async ({ page }) => {
  await page.goto('/products/does-not-exist');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'This piece is no longer available',
  );
});
