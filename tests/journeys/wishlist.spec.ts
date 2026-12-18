import { expect, test, type Page } from '@playwright/test';

import { closeBag, isMobile, productPanel } from '../helpers';

/*
 * Journey 3: heart three pieces across a listing and a product page -> /wishlist -> move one
 * to the bag with the size picker -> remove one and Undo -> share the list.
 */

const heart = (scope: ReturnType<Page['locator']>) =>
  scope.getByRole('button', { name: /^(Add to|Remove from) wishlist$/ });

test('wishlist', async ({ page, context }, info) => {
  const mobile = isMobile(info.project.name);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});

  // Two from the listing.
  await page.goto('/shop/saree');
  await page.waitForLoadState('networkidle');
  const cards = page.getByRole('region', { name: 'Saree products' }).locator('ul.grid > li');
  for (const index of [0, 1]) {
    const button = heart(cards.nth(index)).first();
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  }

  // One from a product page (no saved size: Move to bag will ask for one).
  await page.goto('/products/kurti-ivory-chanderi-01');
  await page.waitForLoadState('networkidle');
  const productHeart = heart(productPanel(page)).first();
  await productHeart.click();
  await expect(productHeart).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/wishlist');
  await page.waitForLoadState('networkidle');
  const saved = page.getByRole('region', { name: 'Saved pieces' }).locator('article');
  await expect(saved).toHaveCount(3);

  // Move the kurti to the bag through the size picker.
  const kurti = saved.filter({ has: page.locator('a[href*="/products/kurti-ivory-chanderi-01"]') });
  await kurti.getByRole('button', { name: 'Move to bag' }).click();
  const picker = mobile
    ? page.getByRole('dialog', { name: 'Select size' })
    : page.getByRole('dialog', { name: /^Choose a size/ });
  await picker.getByRole('radio', { name: 'M', exact: true }).click();
  await picker.getByRole('button', { name: 'Move to bag' }).click();
  await expect(page.getByText('Moved to bag')).toBeVisible();
  if (!mobile) await closeBag(page);
  await expect(saved).toHaveCount(2);

  // Remove one, then Undo.
  await saved.first().getByRole('button', { name: 'Remove from wishlist' }).click();
  await expect(saved).toHaveCount(1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(saved).toHaveCount(2);

  // Share.
  await page.getByRole('button', { name: 'Share list' }).click();
  await expect(page.getByText(/Link copied|Copy this link/)).toBeVisible();
});
