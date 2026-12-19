import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* Search: predictive overlay (header icon, tab bar, Cmd/Ctrl+K) and the /search page. */

const LEHENGA_COUNT = 15;

const overlay = (page: Page) => page.getByRole('dialog', { name: 'Search' });
const input = (page: Page) => overlay(page).getByRole('combobox', { name: 'Search products' });
const heading = (page: Page) => page.getByRole('heading', { level: 1 });

async function home(page: Page) {
  await page.goto('/');
  // Clicks before hydration are lost.
  await page.waitForLoadState('networkidle');
}

/** Opens the overlay the way each breakpoint offers it. */
async function openOverlay(page: Page, project: string) {
  if (project === 'mobile') {
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Search' })
      .click();
  } else {
    await page.getByRole('banner').getByRole('link', { name: 'Search' }).click();
  }
  await expect(input(page)).toBeFocused();
}

test.describe('search overlay', () => {
  test('"lehnga" finds lehengas; Enter opens /search?q=lehnga with results', async ({
    page,
  }, info) => {
    await home(page);
    await openOverlay(page, info.project.name);

    // Empty state: trending and category tiles.
    await expect(overlay(page).getByRole('heading', { name: 'Trending' })).toBeVisible();
    await expect(overlay(page).getByRole('heading', { name: 'Shop by category' })).toBeVisible();

    await input(page).fill('lehnga');
    const products = overlay(page).getByRole('listbox', { name: 'Products' });
    await expect(products.getByRole('option').first()).toBeVisible();
    await expect(input(page)).toHaveAttribute('aria-expanded', 'true');

    if (info.project.name === 'mobile') {
      await expect(
        overlay(page).getByRole('button', { name: `See all ${LEHENGA_COUNT} results` }),
      ).toBeVisible();
      await expect(overlay(page).getByText('in Lehenga collection')).toBeVisible();
    } else {
      await expect(overlay(page).getByText(`Products (${LEHENGA_COUNT})`)).toBeVisible();
      await expect(
        overlay(page).getByRole('listbox', { name: 'Collections' }).getByRole('option').first(),
      ).toHaveText('Lehenga');
    }
    // The matched word is bold even though the spelling differs.
    const suggestion = overlay(page)
      .getByRole('listbox', { name: 'Suggestions' })
      .getByRole('option')
      .first();
    await expect(suggestion.locator('strong')).toHaveText('lehenga');

    // Visible product columns: 4 desktop, 3 tablet, 2 mobile.
    const columns = { desktop: 4, tablet: 3, mobile: 2 }[info.project.name] ?? 4;
    await expect
      .poll(() =>
        products.getByRole('option').evaluateAll((items) => {
          const shown = items.filter((el) => el.getBoundingClientRect().width > 0);
          const top = shown[0]?.getBoundingClientRect().top;
          return shown.filter((el) => el.getBoundingClientRect().top === top).length;
        }),
      )
      .toBe(columns);

    await input(page).press('Enter');
    await expect(page).toHaveURL(/\/search\?q=lehnga$/);
    await expect(overlay(page)).toBeHidden();
    await expect(heading(page)).toContainText('Results for “lehnga”');
    await expect(heading(page)).toContainText(`${LEHENGA_COUNT} pieces`);
    const cards = page.getByRole('region', { name: 'Search products' }).locator('ul.grid > li');
    await expect(cards).toHaveCount(LEHENGA_COUNT);
    const hrefs = await cards
      .locator('a[href^="/products/"]')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(hrefs.every((href) => href?.startsWith('/products/lehenga-'))).toBe(true);
    await expect(page.getByRole('searchbox', { name: 'Search products' })).toHaveValue('lehnga');
  });

  test('keyboard: arrows move through options, Enter opens the highlighted one, Esc closes', async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'desktop', 'Keyboard flow on desktop');
    await home(page);
    await page.keyboard.press('ControlOrMeta+k');
    await expect(input(page)).toBeFocused();

    await input(page).fill('kurti');
    const first = overlay(page)
      .getByRole('listbox', { name: 'Suggestions' })
      .getByRole('option')
      .first();
    await expect(first).toBeVisible();

    await page.keyboard.press('ArrowDown');
    const firstId = await first.getAttribute('id');
    await expect(input(page)).toHaveAttribute('aria-activedescendant', firstId!);
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await expect(input(page)).not.toHaveAttribute('aria-activedescendant', firstId!);
    await page.keyboard.press('ArrowUp');
    await expect(input(page)).toHaveAttribute('aria-activedescendant', firstId!);
    await page.keyboard.press('ArrowUp'); // back to the text
    await expect(input(page)).not.toHaveAttribute('aria-activedescendant');

    // Walk down to the first product and open it.
    const product = overlay(page)
      .getByRole('listbox', { name: 'Products' })
      .getByRole('option')
      .first();
    const productId = await product.getAttribute('id');
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('ArrowDown');
      if ((await input(page).getAttribute('aria-activedescendant')) === productId) break;
    }
    await expect(input(page)).toHaveAttribute('aria-activedescendant', productId!);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/products\/kurti-/);
    await expect(overlay(page)).toBeHidden();

    // Esc closes.
    await page.keyboard.press('ControlOrMeta+k');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(overlay(page)).toBeHidden();
  });

  test('"zzzz" shows the no-results state in the overlay and on the page', async ({
    page,
  }, info) => {
    await home(page);
    await openOverlay(page, info.project.name);
    await input(page).fill('zzzz');
    await expect(
      overlay(page).getByRole('heading', { name: 'No results for “zzzz”' }),
    ).toBeVisible();
    await expect(overlay(page).getByText('Check the spelling, or try one of these:')).toBeVisible();
    await expect(input(page)).toHaveAttribute('aria-expanded', 'false');

    await input(page).press('Enter');
    await expect(page).toHaveURL(/\/search\?q=zzzz$/);
    await expect(heading(page)).toHaveText('No results for “zzzz”');
    await expect(page.locator('main').getByRole('link', { name: 'New In' })).toHaveAttribute(
      'href',
      '/shop/new-arrivals',
    );
    await expect(
      page.locator('main').getByRole('heading', { name: 'Popular right now' }),
    ).toBeVisible();
    if (info.project.name === 'mobile') {
      // No Sort | Filter bar here, so the tab bar is back.
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    }
  });

  test('recent searches persist across reloads and can be cleared', async ({ page }, info) => {
    await home(page);
    await openOverlay(page, info.project.name);
    await input(page).fill('silk saree');
    await input(page).press('Enter');
    await expect(page).toHaveURL(/\/search\?q=silk%20saree$/);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.keyboard.press('ControlOrMeta+k');
    const recent = overlay(page).getByRole('region', { name: 'Recent searches' });
    await expect(recent.getByRole('button', { name: 'silk saree' })).toBeVisible();
    await recent.getByRole('button', { name: 'Clear' }).click();
    await expect(recent).toHaveCount(0);
  });

  test('has no axe violations with results showing', async ({ page }, info) => {
    await home(page);
    await openOverlay(page, info.project.name);
    await input(page).fill('kurti');
    await expect(
      overlay(page).getByRole('listbox', { name: 'Products' }).getByRole('option').first(),
    ).toBeVisible();
    await page.keyboard.press('ArrowDown');
    const { violations } = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
});

test.describe('search page', () => {
  test('filters, chips and the listing empty state work on results', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Sidebar on desktop');
    await page.goto('/search?q=silk');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveTitle(/^Search: silk/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    const sidebar = page.getByRole('complementary', { name: 'Filters' });
    const before = Number((await heading(page).textContent())!.match(/— (\d+)/)![1]);
    await sidebar.getByRole('checkbox', { name: /^Saree/ }).click();
    await expect(page).toHaveURL(/\/search\?q=silk&category=saree$/);
    await expect(page.getByRole('list', { name: 'Applied filters' })).toContainText('Saree');
    await expect
      .poll(async () => Number((await heading(page).textContent())!.match(/— (\d+)/)![1]))
      .toBeLessThan(before);

    // Filters that hide every match: the listing's own empty state, not "No results".
    await page.goto('/search?q=velvet&colour=blue');
    await expect(
      page.getByRole('heading', { name: 'No pieces match these filters' }),
    ).toBeVisible();
  });

  test('empty query shows trending searches and category tiles', async ({ page }) => {
    await page.goto('/search');
    await expect(heading(page)).toHaveText('Search');
    await expect(page.getByRole('link', { name: 'Bridal lehenga' })).toHaveAttribute(
      'href',
      '/search?q=Bridal%20lehenga',
    );
    await expect(page.getByRole('heading', { name: 'Shop by category' })).toBeVisible();
  });

  test('the page search box submits a new query', async ({ page }) => {
    await page.goto('/search?q=kurti');
    await page.waitForLoadState('networkidle');
    const box = page.getByRole('searchbox', { name: 'Search products' });
    await expect(box).toHaveValue('kurti');
    await box.fill('sarees');
    await box.press('Enter');
    await expect(page).toHaveURL(/\/search\?q=sarees$/);
    await expect(heading(page)).toContainText('Results for “sarees”');
  });

  test('has no axe violations', async ({ page }) => {
    await page.goto('/search?q=kurti');
    await expect(heading(page)).toContainText('Results for');
    await page.waitForLoadState('networkidle');
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
});
