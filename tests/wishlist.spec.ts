import { expect, test, type Page } from '@playwright/test';

/* Wishlist: hearts on cards and the product page, header badge, toasts, persistence. */

const cards = (page: Page) =>
  page.getByRole('region', { name: 'Kurti products' }).locator('ul.grid > li');

async function openKurti(page: Page) {
  await page.goto('/shop/kurti');
  // Hearts only work once hydrated.
  await page.waitForLoadState('networkidle');
}

const heart = (scope: ReturnType<Page['locator']>) =>
  scope.getByRole('button', { name: /^(Add to|Remove from) wishlist$/ });

test.describe('wishlist', () => {
  test('heart on the listing: toast, header badge, reload keeps it, Undo after removing', async ({
    page,
  }, info) => {
    await openKurti(page);
    const card = cards(page).first();
    const button = heart(card);
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(button).toHaveAccessibleName('Add to wishlist');

    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(button).toHaveAccessibleName('Remove from wishlist');
    await expect(page.getByText('Saved to wishlist')).toBeVisible();
    await expect(page.getByRole('button', { name: 'View' })).toBeVisible();

    const headerLink = page.getByRole('banner').getByRole('link', { name: /^Wishlist/ });
    if (info.project.name === 'desktop') {
      await expect(headerLink).toHaveAccessibleName('Wishlist, 1 item');
      await expect(headerLink).toHaveAttribute('href', '/wishlist');
      await expect(headerLink.getByText('1', { exact: true })).toBeVisible();
    }

    // Reload: still saved (localStorage), filled only after mount.
    // aria-pressed turns true only after hydration, so it doubles as the "ready" signal.
    await page.reload();
    await expect(heart(cards(page).first())).toHaveAttribute('aria-pressed', 'true');
    if (info.project.name === 'desktop') {
      await expect(headerLink).toHaveAccessibleName('Wishlist, 1 item');
    }

    // Un-heart, then Undo.
    await heart(cards(page).first()).click();
    await expect(heart(cards(page).first())).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText('Removed from wishlist')).toBeVisible();
    if (info.project.name === 'desktop') await expect(headerLink).toHaveAccessibleName('Wishlist');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(heart(cards(page).first())).toHaveAttribute('aria-pressed', 'true');
    if (info.project.name === 'desktop') {
      await expect(headerLink).toHaveAccessibleName('Wishlist, 1 item');
    }
  });

  test('state is shared across pages and tabs', async ({ page, context }) => {
    await openKurti(page);
    const href = await cards(page)
      .first()
      .locator('a[href^="/products/"]')
      .first()
      .getAttribute('href');
    await heart(cards(page).first()).click();
    await expect(heart(cards(page).first())).toHaveAttribute('aria-pressed', 'true');

    // The product page's hearts show the same state.
    const other = await context.newPage();
    await other.goto(href!);
    await other.waitForLoadState('networkidle');
    const details = other.getByRole('region', { name: 'Product details' });
    const panelHeart = heart(details).first();
    await expect(panelHeart).toHaveAttribute('aria-pressed', 'true');

    // Un-heart in the second tab: the first tab follows (storage event).
    await panelHeart.click();
    await expect(panelHeart).toHaveAttribute('aria-pressed', 'false');
    await expect(heart(cards(page).first())).toHaveAttribute('aria-pressed', 'false');
  });

  test('menus show the wishlist count', async ({ page }, info) => {
    test.skip(info.project.name === 'desktop', 'Menus are tablet and mobile');
    await openKurti(page);
    await heart(cards(page).first()).click();
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(
      page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Wishlist (1)' }),
    ).toHaveAttribute('href', '/wishlist');
  });

  test('bag page: Move to wishlist saves the piece and Undo puts it back', async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'desktop', 'Bag line actions on desktop');
    await page.goto('/products/kurti-green-linen-04?size=s');
    await page.waitForLoadState('networkidle');
    await page
      .getByRole('region', { name: 'Product details' })
      .getByRole('button', { name: /^Add to bag$/i })
      .click();
    await page.waitForTimeout(800);
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    await page.getByRole('button', { name: 'Move to wishlist' }).first().click();
    await expect(page.getByText('Moved to wishlist')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Your bag is empty' })).toBeVisible();
    await expect(
      page.getByRole('banner').getByRole('link', { name: 'Wishlist, 1 item' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('heading', { name: 'Your bag is empty' })).toBeHidden();
    await expect(
      page.getByRole('banner').getByRole('link', { name: 'Wishlist', exact: true }),
    ).toBeVisible();
  });
});
