import { expect, test, type Page } from '@playwright/test';

/* Cart layer and drawer: server-priced cart in a cookie, optimistic UI, drawer on md+. */

const URL = '/products/kurti-ivory-chanderi-01'; // ₹3,495
const panel = (page: Page) => page.getByRole('region', { name: 'Product details' });
const drawer = (page: Page) => page.getByRole('dialog', { name: /Your Bag/ });

async function addFromProductPage(page: Page, size = 'm') {
  await page.goto(`${URL}?size=${size}`);
  await page.waitForLoadState('networkidle');
  await panel(page)
    .getByRole('button', { name: /^Add to bag$/i })
    .click();
}

test.describe('cart', () => {
  test('md+: add, change quantity, persist across reload, remove and undo', async ({
    page,
  }, info) => {
    test.skip(info.project.name === 'mobile', 'drawer is md+ only');
    // ₹1,495 a piece: under the ₹2,999 free-shipping threshold until the third.
    await page.goto('/products/kurti-white-cotton-07?size=m');
    await page.waitForLoadState('networkidle');
    await panel(page)
      .getByRole('button', { name: /^Add to bag$/i })
      .click();
    await expect(drawer(page)).toBeVisible();
    await expect(drawer(page)).toContainText('(1)');
    await expect(drawer(page)).toContainText('White · M');
    await expect(drawer(page)).toContainText('₹ 1,504 away from free shipping');

    const plus = drawer(page).getByRole('button', { name: 'Increase quantity' });
    await plus.click();
    await expect(drawer(page)).toContainText('(2)');
    await expect(drawer(page).getByText('₹ 2,990')).toBeVisible();
    await plus.click();
    await expect(drawer(page).getByText('₹ 4,485')).toBeVisible();
    await expect(drawer(page).getByText('You’ve unlocked free shipping')).toBeVisible();

    // Persisted on the server side (cookie): survives a reload once the saves are done.
    await expect(drawer(page).getByRole('list', { name: 'Items in your bag' })).not.toHaveAttribute(
      'aria-busy',
      'true',
    );
    await page.reload();
    await page.waitForLoadState('networkidle');
    const bag = page.getByRole('link', { name: 'Bag, 3 pieces' });
    await expect(bag).toBeVisible();
    await bag.click();
    await expect(drawer(page).getByText('₹ 4,485')).toBeVisible();

    await drawer(page)
      .getByRole('button', { name: /^Remove/ })
      .click();
    await expect(drawer(page).getByText('Your bag is empty')).toBeVisible();
    // Undo sits in the drawer (a toast outside the modal drawer could not be used).
    await expect(drawer(page).getByRole('status')).toContainText(
      'Removed [Product name] · White · M',
    );
    await expect(drawer(page).getByRole('button', { name: 'Undo' })).toBeFocused();
    await drawer(page).getByRole('button', { name: 'Undo' }).click();
    await expect(drawer(page)).toContainText('White · M');
    await expect(drawer(page)).toContainText('(3)');
  });

  test('md+: the empty drawer offers the collections', async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'drawer is md+ only');
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.getByRole('link', { name: 'Bag, 0 pieces' }).click();
    await expect(drawer(page).getByText('Your bag is empty')).toBeVisible();
    for (const label of ['Shop Kurti', 'Shop Lehenga', 'Shop Saree']) {
      await expect(drawer(page).getByRole('link', { name: label })).toBeVisible();
    }
  });

  test('stock limit: the + button stops at what is available', async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'drawer is md+ only');
    await addFromProductPage(page);
    const plus = drawer(page).getByRole('button', { name: 'Increase quantity' });
    // Keep adding until the limit (stock or 10) disables the button.
    for (let i = 0; i < 12 && (await plus.isEnabled()); i++) {
      await plus.click();
      await page.waitForTimeout(150);
    }
    await expect(plus).toBeDisabled();
    await expect(
      drawer(page)
        .getByText(/^Only \d+ left$/)
        .or(drawer(page).getByText('(10)')),
    ).toBeVisible();
  });

  test('mobile: toast instead of the drawer; the count survives a reload', async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'mobile', 'mobile only');
    await page.goto(`${URL}?size=m`);
    await page.waitForLoadState('networkidle');
    await panel(page)
      .getByRole('button', { name: /^Add to bag$/i })
      .scrollIntoViewIfNeeded();
    await panel(page)
      .getByRole('button', { name: /^Add to bag$/i })
      .click();
    await expect(page.getByText('Added to bag')).toBeVisible();
    await page.waitForTimeout(800);
    await expect(drawer(page)).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Bag, 1 piece' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('link', { name: 'Bag, 1 piece' })).toBeVisible();
  });
});
