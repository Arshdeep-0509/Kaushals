import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const hero = (page: Page) => page.getByRole('region', { name: 'Featured collections' });
const slide = (page: Page) => hero(page).locator('[aria-roledescription="slide"]');

/** Scrolls the whole page so every in-view reveal has run. */
async function revealAll(page: Page) {
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 500) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(800);
}

test.describe('home', () => {
  test('loads with no console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Grace, woven in gold');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('hero controls change the slide and counter', async ({ page }, testInfo) => {
    await page.goto('/');
    await expect(slide(page)).toHaveAttribute('aria-label', '1 of 3');
    if (testInfo.project.name === 'mobile') {
      await hero(page).getByRole('button', { name: 'Show slide 2' }).click();
      await expect(slide(page)).toHaveAttribute('aria-label', '2 of 3');
      await hero(page).getByRole('button', { name: 'Show slide 1' }).click();
      await expect(slide(page)).toHaveAttribute('aria-label', '1 of 3');
    } else {
      await hero(page).getByRole('button', { name: 'Next slide' }).click();
      await expect(slide(page)).toHaveAttribute('aria-label', '2 of 3');
      await expect(hero(page).getByText(/02\s*\/\s*03/)).toBeVisible();
      await hero(page).getByRole('button', { name: 'Previous slide' }).click();
      await expect(slide(page)).toHaveAttribute('aria-label', '1 of 3');
    }
  });

  test('header turns solid after scrolling', async ({ page }) => {
    await page.goto('/');
    const header = page.locator('header').first();
    await expect(header).not.toHaveAttribute('data-solid');
    await page.evaluate(() => window.scrollTo(0, 220));
    await expect(header).toHaveAttribute('data-solid', '');
  });

  test('mobile: tab bar, menu and search', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', 'mobile only');
    await page.goto('/');
    const tabBar = page.getByRole('navigation', { name: 'Main' });
    await expect(tabBar).toBeVisible();

    await tabBar.getByRole('link', { name: 'Shop' }).click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();

    await tabBar.getByRole('link', { name: 'Search' }).click();
    const search = page.getByRole('dialog', { name: 'Search' });
    await expect(search).toBeVisible();
    await search.getByRole('searchbox', { name: 'Search products' }).fill('kurti');
    await expect(search.getByRole('article').first()).toBeVisible();
    await expect(search.getByRole('button', { name: /See all \d+ results/ })).toBeVisible();
  });

  test('tablet: hamburger opens the left drawer', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'tablet', 'tablet only');
    await page.goto('/');
    // Clicks before hydration are lost; wait for the page to settle under suite load.
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    await page.getByRole('button', { name: 'Open menu' }).click();
    const drawer = page.getByRole('dialog', { name: 'Menu' });
    await expect(drawer).toBeVisible();
    // Wait for the slide-in to finish before measuring.
    await expect.poll(async () => Math.round((await drawer.boundingBox())?.x ?? -1)).toBe(0);
    expect(Math.round((await drawer.boundingBox())?.width ?? 0)).toBe(440);
  });

  test('desktop: mega menu opens on hover and closes on Esc', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop only');
    await page.goto('/');
    const shop = page.getByRole('button', { name: 'Shop' });
    await shop.hover();
    await expect(shop).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('navigation', { name: 'Shop menu' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(shop).toHaveAttribute('aria-expanded', 'false');
  });

  for (const section of ['New Arrivals', 'Bestsellers']) {
    test(`desktop: ${section} cards hover like the shop grid`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop', 'hover devices only');
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      const card = page.getByRole('list', { name: section }).getByRole('article').first();
      const next = card.getByRole('button', { name: 'Next image' });
      /** Label of the slide that is showing (not aria-hidden). */
      const showing = () =>
        card.locator('div.shrink-0:not([aria-hidden]) [role="img"]').getAttribute('aria-label');

      // Hover: back photo and arrows; no quick-add row.
      await expect(async () => {
        await card.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await card.hover();
        await expect(next).toHaveCSS('opacity', '1', { timeout: 1_000 });
      }).toPass({ timeout: 20_000 });
      await expect.poll(showing).toMatch(/· Back · 3:4$/);
      await expect(card.getByRole('button', { name: /^Add size/ })).toHaveCount(0);

      // Arrows slide through the rest (keyboard: no pointer races under load).
      await next.focus();
      await page.keyboard.press('Enter');
      await expect(card.getByText(/^Image 3 of \d$/)).toBeAttached();
      await expect.poll(showing).toMatch(/· Detail · 3:4$/);
    });
  }

  test('desktop: Instagram arrows scroll the strip', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'desktop only');
    await page.goto('/');
    const prev = page.getByRole('button', { name: 'Previous posts' });
    const next = page.getByRole('button', { name: 'Next posts' });
    await next.scrollIntoViewIfNeeded();
    await expect(prev).toBeDisabled();
    const strip = page.getByRole('list', { name: /Instagram posts/ });
    await next.click();
    await expect.poll(() => strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await expect(prev).toBeEnabled();
  });

  test('newsletter: invalid then valid submission', async ({ page }) => {
    await page.goto('/');
    const section = page.locator('section[aria-labelledby="home-newsletter"]');
    await section.scrollIntoViewIfNeeded();
    const email = section.getByRole('textbox', { name: 'Email address' });
    const submit = section.getByRole('button', { name: 'Subscribe' });

    await submit.click();
    await expect(section.getByText('Enter your email address.')).toBeVisible();
    await email.fill('not-an-email');
    await email.press('Enter');
    await expect(section.getByText('Enter a valid email address.')).toBeVisible();
    await expect(email).toHaveAttribute('aria-invalid', 'true');

    await email.fill('ananya@example.com');
    await email.press('Enter');
    await expect(section.getByRole('status')).toHaveText('Thank you — you’re on the list.');
  });

  test('axe: no serious or critical violations', async ({ page }) => {
    await page.goto('/');
    await revealAll(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(
      serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
});
