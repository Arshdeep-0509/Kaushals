import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* Content pages: help navigation, FAQ search, "On this page", size guide, links. */

const HANDLES = [
  'about',
  'craft',
  'careers',
  'shipping',
  'returns',
  'privacy',
  'terms',
  'faq',
  'size-guide',
];

const helpNav = (page: Page) => page.getByRole('navigation', { name: 'Help pages' });

test.describe('content pages', () => {
  test('FAQ: first question open, live search, structured data', async ({ page }, info) => {
    await page.goto('/pages/faq');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveTitle(/^Frequently asked questions/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Frequently Asked Questions');

    const questions = page.locator('main').getByRole('button', { expanded: false });
    const first = page.getByRole('button', { name: 'How long does delivery take?' });
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await expect(questions).toHaveCount(6);
    // One open at a time in a group.
    await page.getByRole('button', { name: 'Do you ship outside India?' }).click();
    await expect(first).toHaveAttribute('aria-expanded', 'false');

    const search = page.getByRole('searchbox', { name: 'Search help topics' });
    await search.fill('silk');
    await expect(page.getByRole('heading', { name: 'Products & care' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Orders & shipping' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /silk and zari/ })).toBeVisible();
    await expect(page.getByText('1 question found')).toBeAttached();
    await search.fill('qqqq');
    await expect(page.getByText('No help topics match “qqqq”')).toBeVisible();
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(search).toBeFocused();
    await expect(page.getByRole('heading', { name: 'Orders & shipping' })).toBeVisible();

    const blocks = (
      await page.locator('main').locator('script[type="application/ld+json"]').allTextContents()
    ).map((text) => JSON.parse(text) as Record<string, unknown>);
    const data = blocks.find((b) => b['@type'] === 'FAQPage')!;
    expect(data).toBeTruthy();
    expect(data.mainEntity).toHaveLength(7);

    // The current page is marked, and on mobile scrolled into view in the pill row.
    const current = helpNav(page).getByRole('link', { name: 'FAQ' });
    await expect(current).toHaveAttribute('aria-current', 'page');
    await expect(current).toBeInViewport({ ratio: 0.9 });
    if (info.project.name === 'mobile') {
      await expect(
        page.getByRole('navigation', { name: 'Main' }).locator('[aria-current="page"]'),
      ).toHaveCount(0);
      await expect(page.getByRole('link', { name: 'Chat on WhatsApp' }).last()).toBeVisible();
    } else {
      await expect(page.locator('main').getByRole('link', { name: 'Contact us' })).toBeVisible();
    }
  });

  test('policy: "On this page" lands each heading just below the sticky header', async ({
    page,
  }, info) => {
    await page.goto('/pages/returns');
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Last updated 22 Nov 2026')).toBeVisible();
    if (info.project.name !== 'desktop') {
      await expect(page.getByRole('link', { name: 'Refunds' })).toBeHidden();
      await page.locator('summary', { hasText: 'On this page' }).click();
    }
    const toc = page.getByRole('navigation', { name: 'On this page' }).filter({ visible: true });
    await expect(toc.getByRole('link')).toHaveCount(6);

    const header = page.getByRole('banner');
    for (const name of ['Exchanging a size', 'What can be returned']) {
      // Second jump goes back up, which brings the header back over the page.
      await toc.getByRole('link', { name }).click();
      const heading = page.getByRole('heading', { name });
      await expect
        .poll(async () => {
          const top = (await heading.boundingBox())!.y;
          const box = await header.boundingBox();
          const covered = box ? Math.max(0, box.y + box.height) : 0;
          return top >= covered && top < 200;
        })
        .toBe(true);
    }
    await expect(page).toHaveURL(/#what-can-be-returned$/);
  });

  test('size guide: tabs, units, and a table that scrolls in its own box', async ({ page }) => {
    await page.goto('/pages/size-guide');
    await page.waitForLoadState('networkidle');
    const table = page.getByRole('table');
    await expect(table).toContainText('Length');
    await expect(table.getByRole('row').nth(1)).toContainText('32');
    await page.getByRole('button', { name: 'Cm' }).click();
    await expect(table.getByRole('row').nth(1)).toContainText('81.3');
    await page.getByRole('tab', { name: 'Saree' }).click();
    await expect(table).toContainText('5.5 m');
    await expect(table.getByRole('row').nth(1)).toContainText('81.3'); // the unit carries over
    await expect(page.getByRole('heading', { name: 'How to measure' })).toBeVisible();
    // The measuring steps (the breadcrumb trail is an <ol> too).
    await expect(page.locator('main :not(nav) > ol > li')).toHaveCount(4);
  });

  test('every page: title, no sideways scroll, no axe violations', async ({ page }) => {
    test.slow();
    for (const handle of HANDLES) {
      await page.goto(`/pages/${handle}`);
      await page.waitForLoadState('networkidle');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        new RegExp(`/pages/${handle}$`),
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, handle).toBe(0);
      // Sections fade in as they are reached.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 300) {
          window.scrollTo(0, y);
          await new Promise((resolve) => setTimeout(resolve, 60));
        }
        await new Promise((resolve) => setTimeout(resolve, 900));
      });
      const { violations } = await new AxeBuilder({ page }).include('main').analyze();
      expect(violations.map((v) => `${handle} ${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    }
  });

  test('footer links all resolve; an unknown page is not found', async ({ page, request }) => {
    await page.goto('/pages/faq');
    const hrefs = await page
      .locator('a[href^="/pages/"]')
      .evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute('href')!))]);
    expect(hrefs.length).toBeGreaterThanOrEqual(8);
    for (const href of hrefs) {
      const body = await (await request.get(href)).text();
      expect(body, href).not.toContain('name="robots" content="noindex"');
    }
    await page.goto('/pages/nope');
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/Frequently/);
  });
});
