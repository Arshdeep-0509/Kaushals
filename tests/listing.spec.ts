import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* Desktop listing (lg+). Tablet and mobile layouts: listing-touch.spec.ts. */
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Desktop layout only');
});

const sidebar = (page: Page) => page.getByRole('complementary', { name: 'Filters' });
const results = (page: Page) => page.getByRole('region', { name: 'Kurti products' });
const cards = (page: Page) => results(page).locator('ul.grid > li');
const heading = (page: Page) => page.getByRole('heading', { level: 1 });

/** Distinct left offsets of the cards in the first grid row = column count. */
async function columnCount(page: Page) {
  return cards(page).evaluateAll((items) => {
    const top = items[0]?.getBoundingClientRect().top;
    return items.filter((el) => el.getBoundingClientRect().top === top).length;
  });
}

async function openKurti(page: Page, query = '') {
  await page.goto(`/shop/kurti${query}`);
  await expect(heading(page)).toContainText('Kurti');
  await page.waitForLoadState('networkidle');
}

test.describe('listing · desktop', () => {
  test('matches the artboard layout at 1440 and 1280', async ({ page }) => {
    await openKurti(page);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText(
      'Home/Shop/Kurti',
    );
    await expect(page.locator('[aria-current="page"]', { hasText: 'Kurti' })).toBeVisible();
    await expect(heading(page)).toContainText('— 18 pieces');

    expect(await sidebar(page).evaluate((el) => getComputedStyle(el).position)).toBe('sticky');
    const sort = page.getByRole('combobox', { name: /Sort by/ });
    const sortBox = await sort.boundingBox();
    const headingBox = await heading(page).boundingBox();
    expect(sortBox!.x).toBeGreaterThan(headingBox!.x + headingBox!.width);
    expect(sortBox!.width).toBeGreaterThanOrEqual(220);
    expect(Math.round(sortBox!.height)).toBe(44);

    // Polled: cards stagger in with a small slide, so row tops settle after load.
    await expect.poll(() => columnCount(page)).toBe(4);
    await page.setViewportSize({ width: 1280, height: 900 });
    // Polled: cards stagger in with a small slide, so row tops settle after load.
    await expect.poll(() => columnCount(page)).toBe(3);
    await page.setViewportSize({ width: 1024, height: 800 });
    // Polled: cards stagger in with a small slide, so row tops settle after load.
    await expect.poll(() => columnCount(page)).toBe(3);
  });

  test('Ivory + M + Cotton update URL, grid, counts and chips; chips and Clear all reset', async ({
    page,
  }) => {
    await openKurti(page);
    const colour = sidebar(page).getByRole('group', { name: /Colour/ });
    const ivoryBefore = await colour.getByRole('checkbox', { name: /Ivory/ }).textContent();

    await colour.getByRole('checkbox', { name: /Ivory/ }).click();
    await expect(page).toHaveURL(/\?colour=ivory$/);
    await expect(heading(page)).toContainText('— 8 pieces');
    // Faceted: other colours keep their counts.
    await expect(colour.getByText('(8)').first()).toBeVisible();
    expect(ivoryBefore).toBe(await colour.getByRole('checkbox', { name: /Ivory/ }).textContent());

    await sidebar(page).getByRole('button', { name: /^M\b/ }).click();
    await expect(page).toHaveURL(/\?colour=ivory&size=m$/);
    await sidebar(page)
      .getByRole('checkbox', { name: /^Cotton/ })
      .click();
    await expect(page).toHaveURL(/\?colour=ivory&fabric=cotton&size=m$/);

    const chips = page.getByRole('list', { name: 'Applied filters' });
    await expect(chips.getByRole('button', { name: /^Remove filter/ })).toHaveCount(3);
    await expect(chips.getByRole('button', { name: 'Remove filter Size: M' })).toBeVisible();
    const total = Number((await heading(page).textContent())!.match(/— (\d+)/)![1]);
    await expect(cards(page)).toHaveCount(total);

    await chips.getByRole('button', { name: 'Remove filter Ivory' }).click();
    await expect(page).toHaveURL(/\?fabric=cotton&size=m$/);
    await expect(chips.getByRole('button', { name: /^Remove filter/ })).toHaveCount(2);
    // Focus moved to the neighbouring chip, not <body>.
    await expect(page.locator(':focus')).toHaveAttribute('aria-label', /^Remove filter/);

    await chips.getByRole('button', { name: 'Clear all' }).click();
    await expect(page).toHaveURL(/\/shop\/kurti$/);
    await expect(chips).toHaveCount(0);
    await expect(heading(page)).toContainText('— 18 pieces');
  });

  test('back and forward replay filter states', async ({ page }) => {
    await openKurti(page);
    await sidebar(page)
      .getByRole('checkbox', { name: /^Ivory/ })
      .click();
    await expect(page).toHaveURL(/colour=ivory$/);
    await sidebar(page)
      .getByRole('checkbox', { name: /^Cotton/ })
      .click();
    await expect(page).toHaveURL(/colour=ivory&fabric=cotton$/);

    await page.goBack();
    await expect(page).toHaveURL(/\?colour=ivory$/);
    await expect(sidebar(page).getByRole('checkbox', { name: /^Cotton/ })).not.toBeChecked();
    await expect(sidebar(page).getByRole('checkbox', { name: /^Ivory/ })).toBeChecked();
    await page.goBack();
    await expect(page).toHaveURL(/\/shop\/kurti$/);
    await expect(heading(page)).toContainText('— 18 pieces');
    await page.goForward();
    await expect(page).toHaveURL(/\?colour=ivory$/);
    await expect(heading(page)).toContainText('— 8 pieces');
  });

  test('keyboard: filters toggle with Space, focus survives the URL update, sort is operable', async ({
    page,
  }) => {
    await openKurti(page);
    const ivory = sidebar(page).getByRole('checkbox', { name: /^Ivory/ });
    await ivory.focus();
    await page.keyboard.press('Space');
    await expect(page).toHaveURL(/colour=ivory/);
    await expect(heading(page)).toContainText('— 8 pieces');
    await expect(ivory).toBeFocused();

    // Tab reaches the next control.
    await page.keyboard.press('Tab');
    await expect(sidebar(page).getByRole('checkbox', { name: /^White/ })).toBeFocused();

    // Collapsed group opens from the keyboard.
    const fit = sidebar(page).getByRole('button', { name: /^Fit/ });
    await expect(fit).toHaveAttribute('aria-expanded', 'false');
    await fit.focus();
    await page.keyboard.press('Enter');
    await expect(fit).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(page).toHaveURL(/fit=/);

    const sort = page.getByRole('combobox', { name: /Sort by/ });
    await sort.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('option', { name: 'Price: Low to High' }).press('Enter');
    await expect(page).toHaveURL(/sort=price-asc/);
    await expect(sort).toBeFocused();
    await expect(sort).toContainText('Price: Low to High');
  });

  test('price slider commits on release', async ({ page }) => {
    await openKurti(page);
    const min = sidebar(page).getByRole('slider', { name: 'Minimum price' });
    await min.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page).toHaveURL(/price=\d+-$/);
    await expect(page.getByRole('list', { name: 'Applied filters' })).toContainText('Above');
  });

  test('load more appends, writes ?page and survives product → back', async ({ page }) => {
    await page.goto('/shop');
    await page.waitForLoadState('networkidle');
    const region = page.getByRole('region', { name: 'All Products products' });
    const grid = region.locator('ul.grid > li');
    await expect(grid).toHaveCount(24);
    await expect(region.getByText('Showing 24 of 48')).toBeVisible();

    await region.getByRole('button', { name: 'Load more' }).click();
    await expect(grid).toHaveCount(48);
    await expect(page).toHaveURL(/\/shop\?page=2$/);
    await expect(region.getByText('You’ve seen all 48 pieces')).toBeFocused();
    await expect(region.getByRole('button', { name: 'Load more' })).toHaveCount(0);

    // Refresh keeps every loaded product.
    await page.reload();
    await expect(grid).toHaveCount(48);

    // Product → back restores pages and scroll position.
    const target = grid.nth(40);
    await target.scrollIntoViewIfNeeded();
    const scrollY = await page.evaluate(() => window.scrollY);
    await target.getByRole('link').first().click();
    await expect(page).toHaveURL(/\/products\//);
    await page.goBack();
    await expect(page).toHaveURL(/\/shop\?page=2$/);
    await expect(grid).toHaveCount(48);
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
      .toBeGreaterThan(scrollY - 200);
  });

  test('metadata: canonical without params, noindex with 2+ filter groups', async ({ page }) => {
    await openKurti(page, '?colour=ivory&sort=price-asc');
    await expect(page).toHaveTitle(/^Kurti — Indo-western kurti for women/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/shop\/kurti$/);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);

    // Two or more filter groups: noindex, as a header (the metadata is the prerendered one).
    const response = await page.goto('/shop/kurti?colour=ivory&size=m');
    expect(response?.headers()['x-robots-tag']).toBe('noindex, follow');
    const single = await page.goto('/shop/kurti?colour=ivory');
    expect(single?.headers()['x-robots-tag']).toBeUndefined();
  });

  test('hovering a card shows the back photo, and arrows slide through the rest', async ({
    page,
  }) => {
    await openKurti(page);
    const card = cards(page).first();
    const next = card.getByRole('button', { name: 'Next image' });
    /** Label of the slide that is not aria-hidden (the one showing). */
    const showing = () =>
      card.locator('div.shrink-0:not([aria-hidden]) [role="img"]').getAttribute('aria-label');

    await expect(next).toHaveCSS('opacity', '0');
    await card.hover();
    await expect(next).toHaveCSS('opacity', '1');
    // Hover alone swaps to the back photo.
    await expect.poll(showing).toMatch(/· Back · 3:4$/);
    // No quick-add bar on listing cards.
    await expect(card.getByText('Quick add · select size')).toHaveCount(0);
    await expect(card.getByRole('button', { name: /^Add size/ })).toHaveCount(0);

    await next.click();
    await expect(card.getByText('Image 3 of 5')).toBeAttached();
    await expect.poll(showing).toMatch(/· Detail · 3:4$/);
    const previous = card.getByRole('button', { name: 'Previous image' });
    await previous.click();
    await previous.click();
    await previous.click();
    await expect(card.getByText('Image 5 of 5')).toBeAttached(); // wraps around

    // Leaving the card returns to the front photo.
    await page.mouse.move(0, 0);
    await expect.poll(showing).toMatch(/· Front · 3:4$/);
    await expect(card.getByText(/Image \d of 5/)).toHaveCount(0);
  });

  test('has no axe violations', async ({ page }) => {
    await openKurti(page, '?colour=ivory');
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
});
