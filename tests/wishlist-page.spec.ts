import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* /wishlist: cards, Move to bag (size picker), remove + Undo, empty state, shared lists. */

const SIZED = 'kurti-green-linen-04'; // saved with ?size=s
const UNSIZED = 'kurti-ivory-chanderi-01';
const THIRD = 'saree-white-cotton-06';

/** Saves a product from its page (the buy panel's heart). */
async function save(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  const heart = page
    .getByRole('region', { name: 'Product details' })
    // Its name flips to "Remove from wishlist" once saved: match both.
    .getByRole('button', { name: /^(Add to|Remove from) wishlist$/ })
    .first();
  await expect(heart).toHaveAttribute('aria-pressed', 'false');
  await heart.click();
  await expect(heart).toHaveAttribute('aria-pressed', 'true');
}

/** Wishlist cards only (recommendations below are product cards, also <article>s). */
const saved = (page: Page) => page.getByRole('region', { name: 'Saved pieces' }).locator('article');

const card = (page: Page, handle: string) =>
  page
    .getByRole('region', { name: 'Saved pieces' })
    .locator('article', { has: page.locator(`a[href*="/products/${handle}"]`) });

const bagLabel = (page: Page, mobile: boolean) =>
  mobile
    ? page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: /^Bag, / })
    : page.getByRole('banner').getByRole('link', { name: /^Bag, / });

/** The bag drawer opened: wait until it holds focus (Escape before that is lost), then close. */
async function closeBag(page: Page) {
  const drawer = page.getByRole('dialog', { name: /Your Bag/ });
  await expect(drawer).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1); // the size or bulk dialog has gone
  await expect(drawer.getByRole('button', { name: 'Close bag' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
}

test.describe('wishlist page', () => {
  test('save 3, move the unsized one to the bag via the size picker, remove + Undo, empty state', async ({
    page,
  }, info) => {
    const mobile = info.project.name === 'mobile';
    await save(page, `/products/${SIZED}?size=s`);
    await save(page, `/products/${UNSIZED}`);
    await save(page, `/products/${THIRD}`);

    await page.goto('/wishlist');
    await expect(page).toHaveTitle(/^Wishlist/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('(3 pieces)');
    await expect(saved(page)).toHaveCount(3);
    await expect(bagLabel(page, mobile)).toHaveAccessibleName('Bag, 0 pieces');

    // Move to bag without a saved size: the size picker opens first.
    await card(page, UNSIZED).getByRole('button', { name: 'Move to bag' }).click();
    const picker = mobile
      ? page.getByRole('dialog', { name: 'Select size' })
      : page.getByRole('dialog', { name: /^Choose a size/ });
    await expect(picker).toBeVisible();
    const confirm = picker.getByRole('button', { name: 'Move to bag' });
    await expect(confirm).toBeDisabled();
    await picker.getByRole('radio', { name: 'M', exact: true }).click();
    await confirm.click();

    await expect(page.getByText('Moved to bag')).toBeVisible();
    await expect(card(page, UNSIZED)).toHaveCount(0);
    if (!mobile) {
      // md+: the bag drawer opens with the piece (and hides the page from the a11y tree).
      await closeBag(page);
    }
    await expect(page.getByRole('heading', { level: 1 })).toContainText('(2 pieces)');
    await expect(bagLabel(page, mobile)).toHaveAccessibleName('Bag, 1 piece');

    // A saved size moves straight to the bag (no picker).
    await card(page, SIZED).getByRole('button', { name: 'Move to bag' }).click();
    await expect(card(page, SIZED)).toHaveCount(0);
    if (!mobile) {
      await closeBag(page);
    }
    await expect(bagLabel(page, mobile)).toHaveAccessibleName('Bag, 2 pieces');

    // Remove, then Undo.
    await card(page, THIRD).getByRole('button', { name: 'Remove from wishlist' }).click();
    await expect(card(page, THIRD)).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(card(page, THIRD)).toHaveCount(1);

    // Removing the last one shows the empty state.
    await card(page, THIRD).getByRole('button', { name: 'Remove from wishlist' }).click();
    await expect(page.getByRole('heading', { name: 'Your wishlist is empty' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Explore new arrivals' })).toHaveAttribute(
      'href',
      '/shop/new-arrivals',
    );
    await expect(page.getByRole('heading', { name: 'Bestsellers' })).toBeVisible();
  });

  test('a shared link opens a read-only list that can be added to my wishlist', async ({
    page,
  }) => {
    await page.goto(`/wishlist?items=${UNSIZED},${THIRD},not-a-product`);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Shared wishlist');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('(2 pieces)');
    await expect(saved(page)).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Remove from wishlist' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Move to bag' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Add all to my wishlist' }).click();
    await expect(page.getByText('Added 2 pieces to your wishlist')).toBeVisible();
    await page.goto('/wishlist');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('(2 pieces)');
  });

  test('share list copies a link; sort reorders', async ({ page, context }, info) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await save(page, `/products/${THIRD}`); // ₹ 2,495
    await save(page, `/products/${UNSIZED}`); // ₹ 3,495
    await page.goto('/wishlist');
    await expect(saved(page)).toHaveCount(2);

    await page.getByRole('button', { name: 'Share list' }).click();
    await expect(page.getByText(/Link copied|Copy this link/)).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);
    if (copied) expect(copied).toMatch(new RegExp(`/wishlist\\?items=${UNSIZED},${THIRD}$`));

    // Recently added: the last saved first. Price low to high: the saree first.
    const firstHref = () =>
      saved(page).first().locator('a[href^="/products/"]').first().getAttribute('href');
    expect(await firstHref()).toContain(UNSIZED);
    await page.getByRole('combobox', { name: /Sort by/ }).click();
    await page.getByRole('option', { name: 'Price: Low to High' }).click();
    await expect.poll(firstHref).toContain(THIRD);

    if (info.project.name === 'mobile') {
      // Reached from Account: the tab bar keeps Account current.
      await page.goto('/wishlist?from=account');
      const account = page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'Account' });
      await expect(account).toHaveCSS('font-weight', '500');
    }
  });

  test('bulk move: the dialog lists pieces needing a size and moves the rest', async ({
    page,
  }, info) => {
    test.skip(info.project.name === 'mobile', 'Bulk actions are md+');
    await save(page, `/products/${UNSIZED}`);
    await page.goto('/wishlist');
    await page.getByRole('button', { name: 'Move all available to bag' }).click();
    const none = page.getByRole('dialog', { name: 'Choose a size first' });
    await expect(none).toContainText('[Product name] · Ivory');
    await none.getByRole('button', { name: 'Close' }).first().click();

    await save(page, `/products/${SIZED}?size=s`);
    await page.goto('/wishlist');
    await page.getByRole('button', { name: 'Move all available to bag' }).click();
    const dialog = page.getByRole('dialog', { name: 'Move 1 piece to your bag?' });
    await expect(dialog.getByRole('listitem')).toHaveCount(1);
    await dialog.getByRole('button', { name: 'Move 1 to bag' }).click();
    await closeBag(page);
    await expect(saved(page)).toHaveCount(1);
    await expect(card(page, UNSIZED)).toHaveCount(1);
  });

  test('sold out: badge and Notify me form; links keep the saved colour', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() =>
      localStorage.setItem(
        'kaushals:wishlist',
        JSON.stringify([
          {
            handle: 'kurti-brown-handloom-06',
            colour: 'Ivory',
            addedAt: '2026-12-01T10:00:00.000Z',
          },
        ]),
      ),
    );
    await page.goto('/wishlist');
    const piece = card(page, 'kurti-brown-handloom-06');
    await expect(piece.getByText('Sold out')).toBeVisible();
    await expect(piece.getByRole('heading').getByRole('link')).toHaveAttribute(
      'href',
      '/products/kurti-brown-handloom-06?colour=ivory',
    );
    await piece.getByRole('button', { name: 'Notify me' }).click();
    await expect(page.getByRole('dialog').getByLabel('Email for restock alert')).toBeVisible();
  });

  test('has no axe violations', async ({ page }) => {
    await save(page, `/products/${UNSIZED}`);
    await page.goto('/wishlist');
    await expect(saved(page)).toHaveCount(1);
    // Cards fade in: half-transparent text would fail the contrast check.
    await expect(saved(page).first().locator('xpath=ancestor::li')).toHaveCSS('opacity', '1');
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
});
