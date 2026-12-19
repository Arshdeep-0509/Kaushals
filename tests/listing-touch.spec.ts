import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* Tablet (md–lg) and mobile (< md) listing: drawer / sheets with staged filters. */

const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const results = (page: Page) => page.getByRole('region', { name: 'Kurti products' });
const cards = (page: Page) => results(page).locator('ul.grid > li');
const dialog = (page: Page) => page.getByRole('dialog');
const chips = (page: Page) => page.getByRole('list', { name: 'Applied filters' });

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

/** The staged total on the apply button ("Show 8 items", "Apply · 8 items"). */
async function stagedCount(page: Page, name: RegExp) {
  const button = dialog(page).getByRole('button', { name });
  await expect(button).not.toHaveAttribute('aria-busy');
  const text = (await button.textContent()) ?? '';
  return Number(/(\d+)/.exec(text)?.[1]);
}

test.describe('listing · tablet', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'tablet', 'Tablet layout only');
    await page.setViewportSize({ width: 834, height: 1112 });
  });

  const filtersButton = (page: Page) => page.getByRole('button', { name: /^Filters/ });

  test('matches the artboard at 834: no sidebar, sticky toolbar, 3-column grid', async ({
    page,
  }) => {
    await openKurti(page);
    await expect(heading(page)).toContainText('— 18 pieces');
    await expect(page.getByRole('complementary', { name: 'Filters' })).toBeHidden();
    await expect(filtersButton(page)).toBeVisible();
    const nav = page.getByRole('navigation', { name: 'Sub-categories' });
    for (const label of ['All', 'Kurti sets', 'Co-ords', 'New In', 'Sale']) {
      await expect(nav.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole('combobox', { name: /Sort/ })).toBeVisible();
    // Polled: cards stagger in with a small slide, so row tops settle after load.
    await expect.poll(() => columnCount(page)).toBe(3);

    // Toolbar stays reachable after the header hides on scroll.
    const toolbar = filtersButton(page).locator('xpath=../..');
    expect(await toolbar.evaluate((el) => getComputedStyle(el).position)).toBe('sticky');
    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect(page.locator('header[data-hidden]')).toBeAttached();
    await expect.poll(async () => (await filtersButton(page).boundingBox())?.y).toBeLessThan(20);
    await filtersButton(page).click();
    await expect(dialog(page)).toBeVisible();
  });

  test('drawer stages changes; Show N items applies them in one history entry', async ({
    page,
  }) => {
    await openKurti(page);
    await filtersButton(page).click();
    const drawer = dialog(page);
    await expect(drawer.getByRole('button', { name: /^Colour/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    );

    await drawer.getByRole('checkbox', { name: /^Ivory/ }).click();
    await drawer.getByRole('button', { name: /^Size/ }).click();
    await drawer.getByRole('button', { name: /^M\b/ }).click();
    await drawer.getByRole('button', { name: /^Fabric/ }).click();
    await drawer.getByRole('checkbox', { name: /^Cotton/ }).click();
    await expect(page).toHaveURL(/\/shop\/kurti$/); // nothing applied yet

    await expect.poll(() => stagedCount(page, /^Show \d+ pieces?/)).toBeLessThan(18);
    const expected = await stagedCount(page, /^Show \d+ pieces?/);
    await drawer.getByRole('button', { name: /^Show \d+ pieces?/ }).click();

    await expect(drawer).toBeHidden();
    await expect(page).toHaveURL(/\?colour=ivory&fabric=cotton&size=m$/);
    await expect(heading(page)).toContainText(`— ${expected} piece`);
    await expect(chips(page)).toContainText('Ivory');
    await expect(filtersButton(page)).toContainText('3');
    await expect(filtersButton(page)).toBeFocused();

    await page.goBack();
    await expect(page).toHaveURL(/\/shop\/kurti$/);
    await expect(heading(page)).toContainText('— 18 pieces');
  });

  test('closing without applying discards; Esc and back close the drawer', async ({ page }) => {
    await openKurti(page);
    await filtersButton(page).click();
    await dialog(page)
      .getByRole('checkbox', { name: /^Ivory/ })
      .click();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/shop\/kurti$/);

    await filtersButton(page).click();
    await expect(dialog(page).getByRole('checkbox', { name: /^Ivory/ })).not.toBeChecked();

    await page.goBack(); // Android back
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/shop\/kurti$/);
    await expect(heading(page)).toContainText('Kurti');
  });

  test('focus stays inside the drawer', async ({ page }) => {
    await openKurti(page);
    await filtersButton(page).click();
    for (let i = 0; i < 40; i++) await page.keyboard.press('Tab');
    expect(await dialog(page).evaluate((el) => el.contains(document.activeElement))).toBe(true);
  });

  test('has no axe violations with the drawer open', async ({ page }) => {
    await openKurti(page, '?colour=ivory');
    await filtersButton(page).click();
    await expect(dialog(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
});

test.describe('listing · mobile', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'Mobile layout only');
  });

  const bar = (page: Page) => page.getByRole('button', { name: 'Sort', exact: true });
  const filterButton = (page: Page) => page.getByRole('button', { name: /^Filter(?!s)/ });

  test('matches the artboard at 390: 2 columns, fixed Sort | Filter bar', async ({ page }) => {
    await openKurti(page);
    await expect(heading(page)).toContainText('18 pieces');
    await expect(page.getByRole('combobox', { name: /Sort/ })).toBeHidden();
    // Polled: cards stagger in with a small slide, so row tops settle after load.
    await expect.poll(() => columnCount(page)).toBe(2);
    const sort = await bar(page).boundingBox();
    const filter = await filterButton(page).boundingBox();
    const viewport = page.viewportSize()!;
    expect(Math.round(sort!.height)).toBe(56);
    expect(Math.round(sort!.y + sort!.height)).toBeGreaterThan(viewport.height - 40);
    expect(Math.round(filter!.y)).toBe(Math.round(sort!.y));
    expect(Math.abs(sort!.width - filter!.width)).toBeLessThanOrEqual(1);
  });

  test('sort sheet applies at once and closes; back undoes it', async ({ page }) => {
    await openKurti(page);
    await bar(page).click();
    const sheet = dialog(page);
    await expect(sheet.getByRole('radio', { name: 'Recommended' })).toBeFocused();
    await sheet.getByRole('radio', { name: 'Price: Low to High' }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/\?sort=price-asc$/);
    await expect(bar(page)).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL(/\/shop\/kurti$/);
  });

  test('two-pane filter sheet stages until Apply', async ({ page }) => {
    await openKurti(page);
    await filterButton(page).click();
    const sheet = dialog(page);
    await expect(sheet.getByRole('tab', { name: /^Colour/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await sheet.getByRole('checkbox', { name: /^Ivory/ }).click();
    await sheet.getByRole('tab', { name: /^Size/ }).click();
    await sheet.getByRole('button', { name: /^M\b/ }).click();
    await expect(sheet.getByRole('tab', { name: /^Colour/ })).toContainText('1');
    await expect(page).toHaveURL(/\/shop\/kurti$/);

    await expect.poll(() => stagedCount(page, /^Apply/)).toBeLessThan(18);
    const expected = await stagedCount(page, /^Apply/);
    await sheet.getByRole('button', { name: /^Apply/ }).click();
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/\?colour=ivory&size=m$/);
    await expect(heading(page)).toContainText(`${expected} piece`);
    await expect(filterButton(page)).toContainText('2');
  });

  test('close discards staged changes; back closes the sheet', async ({ page }) => {
    await openKurti(page, '?colour=ivory');
    await filterButton(page).click();
    await dialog(page).getByRole('checkbox', { name: /^Gold/ }).click();
    await dialog(page).getByRole('button', { name: 'Close filters' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\?colour=ivory$/);

    await filterButton(page).click();
    await expect(dialog(page).getByRole('checkbox', { name: /^Gold/ })).not.toBeChecked();
    await expect(dialog(page).getByRole('checkbox', { name: /^Ivory/ })).toBeChecked();
    await page.goBack();
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\?colour=ivory$/);
  });

  test('resizing across breakpoints keeps the URL state', async ({ page }) => {
    await openKurti(page, '?colour=ivory&size=m');
    await expect(chips(page)).toContainText('Ivory');
    await page.setViewportSize({ width: 834, height: 1112 });
    await expect(page.getByRole('button', { name: /^Filters/ })).toContainText('2');
    await expect(chips(page)).toContainText('Size: M');
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(
      page
        .getByRole('complementary', { name: 'Filters' })
        .getByRole('checkbox', { name: /^Ivory/ }),
    ).toBeChecked();
    await expect.poll(() => columnCount(page)).toBe(4);
  });

  test('has no axe violations with the filter sheet open', async ({ page }) => {
    await openKurti(page);
    await filterButton(page).click();
    await expect(dialog(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
});

test.describe('listing · swiping card photos', () => {
  test.beforeEach(({ page: _page }, testInfo) => {
    test.skip(testInfo.project.name === 'desktop', 'Touch screens only');
  });

  /**
   * A real touch drag, so the browser decides between scrolling and tapping. The finger rests
   * before lifting: after an instant flick Chromium drops the next tap, on any scroller.
   */
  async function drag(page: Page, from: [number, number], to: [number, number]) {
    const session = await page.context().newCDPSession(page);
    const point = (t: number) => ({
      x: from[0] + (to[0] - from[0]) * t,
      y: from[1] + (to[1] - from[1]) * t,
    });
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(0)] });
    for (let step = 1; step <= 10; step++) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [point(step / 10)],
      });
      await page.waitForTimeout(20);
    }
    await page.waitForTimeout(200);
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.detach();
  }

  const activeDot = (card: ReturnType<typeof cards>) =>
    card.evaluate((el) => {
      const active = el.querySelector('[data-active]');
      return active ? [...active.parentElement!.children].indexOf(active) : -1;
    });

  test('a swipe changes the photo, a tap opens the product', async ({ page }) => {
    await openKurti(page);
    const card = cards(page).first();
    const track = card.locator('[data-card-swiper]');
    await track.scrollIntoViewIfNeeded();
    await expect.poll(() => activeDot(card)).toBe(0);

    const box = (await track.boundingBox())!;
    const y = box.y + box.height * 0.4;
    const left = box.x + box.width * 0.15;
    const right = box.x + box.width * 0.85;
    await drag(page, [right, y], [left, y]);
    await expect.poll(() => activeDot(card)).toBe(1);
    await expect(page).toHaveURL(/\/shop\/kurti$/);
    await drag(page, [left, y], [right, y]);
    await expect.poll(() => activeDot(card)).toBe(0);

    // The heart stays above the photos.
    const heart = card.getByRole('button', { name: /wishlist$/ });
    await heart.tap();
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/\/shop\/kurti$/);

    await track.tap();
    await expect(page).toHaveURL(/\/products\//);
  });

  test('a vertical swipe on a photo scrolls the page', async ({ page }) => {
    await openKurti(page);
    const card = cards(page).first();
    const track = card.locator('[data-card-swiper]');
    await track.scrollIntoViewIfNeeded();
    const box = (await track.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height * 0.8;
    const before = await page.evaluate(() => window.scrollY);
    await drag(page, [x, y], [x, y - 150]);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 50);
    expect(await activeDot(card)).toBe(0);
  });
});
