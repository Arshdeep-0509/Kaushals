import { expect, test, type Page } from '@playwright/test';

/* Product details, recommendations, recently viewed, SEO and not-found, at every breakpoint. */

const HANDLE = 'kurti-ivory-chanderi-01';
const URL = `/products/${HANDLE}`;
const panel = (page: Page) => page.getByRole('region', { name: 'Product details' });

async function open(page: Page, path = URL) {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
}

test.describe('product details', () => {
  test('facts follow product meta and the selected variant', async ({ page }) => {
    await open(page);
    const facts = panel(page).locator('dl');
    await expect(facts.getByText('Fabric', { exact: true })).toBeVisible();
    await expect(facts.getByText('Chanderi')).toBeVisible();
    await expect(facts.getByText('Neck / Collar')).toBeVisible();
    await expect(facts.getByText('SKU')).toHaveCount(0); // no size chosen yet

    await panel(page)
      .getByRole('radiogroup', { name: /size/i })
      .getByRole('radio', { name: 'M', exact: true })
      .click();
    await expect(facts.getByText('SKU')).toBeVisible();
    await expect(facts.getByText(/^KSH-KUR-01-IVO-M$/)).toBeVisible();
  });

  test('sarees skip garment-only facts', async ({ page }) => {
    await open(page, '/products/saree-ivory-banarasi-01');
    const facts = panel(page).locator('dl');
    await expect(facts.getByText('Saree length')).toBeVisible();
    await expect(facts.getByText('Blouse included')).toBeVisible();
    await expect(facts.getByText('Fit', { exact: true })).toHaveCount(0);
  });

  test('accordions: Description open, one at a time', async ({ page }) => {
    await open(page);
    const description = panel(page).getByRole('button', { name: 'Description' });
    const fabric = panel(page).getByRole('button', { name: 'Fabric & care' });
    await expect(description).toHaveAttribute('aria-expanded', 'true');
    await expect(panel(page).getByText(/\[Product description/)).toBeVisible();

    await fabric.click();
    await expect(fabric).toHaveAttribute('aria-expanded', 'true');
    await expect(description).toHaveAttribute('aria-expanded', 'false');
    await expect(panel(page).getByRole('list', { name: 'Care' })).toContainText('Dry clean only');

    const fit = panel(page).getByRole('button', { name: 'Size & fit' });
    await fit.click();
    await expect(panel(page).getByText('Model is [5’7”] and wears size [S].')).toBeVisible();
    await panel(page).getByRole('button', { name: 'Open size guide' }).click();
    await expect(page.getByRole('dialog', { name: 'Size Guide' })).toBeVisible();
    await page.keyboard.press('Escape');

    await panel(page).getByRole('button', { name: 'Shipping & returns' }).click();
    await expect(panel(page).getByRole('link', { name: 'Shipping policy' })).toHaveAttribute(
      'href',
      '/pages/shipping',
    );
    await expect(panel(page).getByRole('link', { name: 'Returns & exchanges' })).toHaveAttribute(
      'href',
      '/pages/returns',
    );
  });

  test('recommendations: Complete the Look and You May Also Like', async ({ page }, info) => {
    await open(page);
    const look = page.getByRole('region', { name: 'Complete the Look' });
    const like = page.getByRole('region', { name: 'You May Also Like' });
    await look.scrollIntoViewIfNeeded();
    // Complementary pieces are other types; related pieces share this one's type.
    await expect(look.getByRole('article').first()).not.toContainText('Kurti');
    await expect(like.getByRole('article').first()).toContainText('Kurti');
    await expect(like.getByRole('link', { name: '[Product name]' }).first()).not.toHaveAttribute(
      'href',
      URL,
    );

    const visible = (region: typeof look) =>
      region
        .getByRole('article')
        .evaluateAll(
          (cards) => cards.filter((c) => (c as HTMLElement).offsetParent !== null).length,
        );
    const expected = { mobile: 4, tablet: 3, desktop: 4 }[info.project.name] ?? 4;
    expect(await visible(like)).toBe(expected);
    if (info.project.name === 'mobile') {
      // Mobile: Complete the Look is a horizontal rail.
      await expect(look.getByRole('list', { name: 'Complete the Look' })).toHaveCSS(
        'overflow-x',
        'auto',
      );
    } else {
      expect(await visible(look)).toBe(expected);
    }
  });

  test('recently viewed shows the previous product', async ({ page }) => {
    await open(page, '/products/kurti-green-linen-04');
    await open(page);
    const recent = page.getByRole('region', { name: 'Recently Viewed' });
    await recent.scrollIntoViewIfNeeded();
    await expect(recent.getByRole('article')).toHaveCount(1);
    await expect(recent.getByRole('link', { name: '[Product name]' })).toHaveAttribute(
      'href',
      '/products/kurti-green-linen-04',
    );
  });

  test('no recently viewed on a first visit', async ({ page }) => {
    await open(page);
    await page.waitForTimeout(500);
    await expect(page.getByRole('region', { name: 'Recently Viewed' })).toHaveCount(0);
  });

  test('structured data and Open Graph', async ({ page }) => {
    await open(page);
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((els) => els.map((el) => JSON.parse(el.textContent ?? '{}')));
    const product = blocks.find((b) => b['@type'] === 'Product');
    const crumbs = blocks.find((b) => b['@type'] === 'BreadcrumbList');
    expect(product).toBeTruthy();
    expect(product.brand.name).toBe("Kaushal's");
    expect(product.offers.length).toBe(12); // 2 colours x 6 sizes
    expect(product.offers[0].priceCurrency).toBe('INR');
    expect(product.offers[0].url).toMatch(
      /\/products\/kurti-ivory-chanderi-01\?colour=ivory&size=/,
    );
    expect(crumbs.itemListElement).toHaveLength(3);

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      /\/products\/kurti-ivory-chanderi-01$/,
    );
    await expect(page.locator('meta[name="og:type"], meta[property="og:type"]')).toHaveAttribute(
      'content',
      'product',
    );
    await expect(page.locator('meta[name="product:price:currency"]')).toHaveAttribute(
      'content',
      'INR',
    );
  });

  test('unknown product: not-found page with bestsellers', async ({ page }) => {
    await page.goto('/products/no-such-piece');
    await expect(
      page.getByRole('heading', { name: 'This piece is no longer available' }),
    ).toBeVisible();
    await expect(page.getByRole('list', { name: 'Bestsellers' }).getByRole('article')).toHaveCount(
      4,
    );
    await expect(page.getByRole('link', { name: 'Browse all products' })).toHaveAttribute(
      'href',
      '/shop',
    );
  });
});
