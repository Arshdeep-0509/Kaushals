import { expect, test, type Page, type TestInfo } from '@playwright/test';

/* Listing variants and states at every breakpoint (mobile, tablet, desktop projects). */

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const cards = (page: Page, title: string) =>
  page.getByRole('region', { name: `${title} products` }).locator('ul.grid > li');

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(heading(page)).toBeVisible();
  await page.waitForLoadState('networkidle');
}

/** Ticks filters the way each layout does it: sidebar (instant) or drawer / sheet + apply. */
async function applyFilters(page: Page, info: TestInfo, picks: [group: string, option: RegExp][]) {
  const project = info.project.name;
  if (project === 'desktop') {
    const sidebar = page.getByRole('complementary', { name: 'Filters' });
    for (const [, option] of picks) {
      const control = sidebar
        .getByRole('checkbox', { name: option })
        .or(sidebar.getByRole('button', { name: option }));
      await control.first().click();
      await expect(page).toHaveURL(new RegExp(option.source.replace(/^\^|\\b$/g, ''), 'i'));
    }
    return;
  }
  const opener =
    project === 'tablet'
      ? page.getByRole('button', { name: /^Filters/ })
      : page.getByRole('button', { name: /^Filter(?!s)/ });
  await opener.click();
  const sheet = page.getByRole('dialog');
  for (const [group, option] of picks) {
    if (project === 'tablet') {
      const trigger = sheet.getByRole('button', { name: new RegExp(`^${group}`) });
      if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
    } else {
      await sheet.getByRole('tab', { name: new RegExp(`^${group}`) }).click();
    }
    await sheet
      .getByRole('checkbox', { name: option })
      .or(sheet.getByRole('button', { name: option }))
      .first()
      .click();
  }
  const apply = sheet.getByRole('button', { name: project === 'tablet' ? /^Show/ : /^Apply/ });
  await expect(apply).not.toHaveAttribute('aria-busy');
  await apply.click();
  await expect(sheet).toBeHidden();
}

test.describe('listing variants and states', () => {
  test('Ivory + M filters the grid and the count', async ({ page }, info) => {
    await open(page, '/shop/kurti');
    await applyFilters(page, info, [
      ['Colour', /^Ivory/],
      ['Size', /^M\b/],
    ]);
    await expect(page).toHaveURL(/\/shop\/kurti\?colour=ivory&size=m$/);
    const count = Number(/(\d+) pieces?/.exec((await heading(page).textContent()) ?? '')?.[1]);
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThan(18);
    await expect(cards(page, 'Kurti')).toHaveCount(count);
  });

  test('no matches: names the strongest filter, and removing it restores results', async ({
    page,
  }) => {
    await open(page, '/shop/kurti?colour=black&fabric=cotton&size=xxl');
    await expect(
      page.getByRole('heading', { name: 'No pieces match these filters' }),
    ).toBeVisible();
    await expect(page.getByText('Removing Black would show 5 pieces.')).toBeVisible();
    // The applied chips stay removable.
    await expect(page.getByRole('button', { name: 'Remove filter Black' })).toBeVisible();

    await page.getByRole('button', { name: 'Remove Black', exact: true }).click();
    await expect(page).toHaveURL(/\/shop\/kurti\?fabric=cotton&size=xxl$/);
    await expect(heading(page)).toContainText('5 pieces');
    await expect(cards(page, 'Kurti')).toHaveCount(5);
  });

  test('load more appends the next page', async ({ page }) => {
    await open(page, '/shop');
    await expect(heading(page)).toContainText('All Products');
    await expect(cards(page, 'All Products')).toHaveCount(24);
    await page.getByRole('button', { name: 'Load more' }).click();
    await expect(cards(page, 'All Products')).toHaveCount(48);
    await expect(page.getByText('You’ve seen all 48 pieces')).toBeVisible();
    await expect(page).toHaveURL(/\/shop\?page=2$/);
  });

  test('Sale: discount strip, Better Discount by default (not in the URL)', async ({ page }) => {
    await open(page, '/shop/sale');
    await expect(page.getByText(/^Up to \d+% off · limited time$/)).toBeVisible();
    await expect(page).toHaveURL(/\/shop\/sale$/);
    const sort = page.getByRole('combobox', { name: /Sort/ });
    if (await sort.isVisible()) await expect(sort).toContainText('Better Discount');
  });

  test('New Arrivals, occasions and /shop chips', async ({ page }, info) => {
    await open(page, '/shop/new-arrivals');
    const all = cards(page, 'New Arrivals');
    const total = await all.count();
    expect(total).toBeGreaterThan(0);
    // Every card is badged New (Sold out would win, if any).
    await expect(all.getByText(/^(New|Sold out)$/)).toHaveCount(total);

    await open(page, '/shop/festive');
    await expect(page.getByText('Shop by occasion')).toBeVisible();
    if (info.project.name === 'desktop') {
      const sidebar = page.getByRole('complementary', { name: 'Filters' });
      await expect(sidebar.getByRole('button', { name: /^Colour/ })).toBeVisible();
      await expect(sidebar.getByRole('button', { name: /^Occasion/ })).toHaveCount(0);
    }

    if (info.project.name !== 'desktop') {
      await open(page, '/shop');
      const chips = page.getByRole('navigation', { name: 'Sub-categories' }).getByRole('listitem');
      await expect(chips).toHaveText(['All', 'Kurti', 'Lehenga', 'Saree', 'New In', 'Sale']);
    }
  });

  test('back to top appears after two screens and returns to the top', async ({ page }) => {
    await open(page, '/shop');
    const button = page.getByRole('button', { name: 'Back to top' });
    await expect(button).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2.5));
    await expect(button).toBeVisible();
    const box = await button.boundingBox();
    expect(Math.round(box!.width)).toBe(44);
    await button.click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });
});
