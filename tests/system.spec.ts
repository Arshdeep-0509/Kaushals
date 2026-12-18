import { expect, test, type Page } from '@playwright/test';

/* System states: consent, offline, toasts over bottom bars, errors, loading, progress. */

const kurtiCards = (page: Page) =>
  page.getByRole('region', { name: 'Kurti products' }).locator('ul.grid > li');

const heart = (scope: ReturnType<Page['locator']>) =>
  scope.getByRole('button', { name: /^(Add to|Remove from) wishlist$/ });

async function consentCookie(page: Page) {
  const cookie = (await page.context().cookies()).find((c) => c.name === 'kaushals_consent');
  return cookie ? JSON.parse(decodeURIComponent(cookie.value)) : null;
}

test.describe('cookie consent', () => {
  // A first visit: no stored choice (the config stores one for every other test).
  test.use({ storageState: { cookies: [], origins: [] } });

  test('appears once after 1s, never blocks, and the choice persists', async ({ page }, info) => {
    await page.goto('/');
    const banner = page.getByRole('region', { name: 'Cookie consent' });
    await expect(banner).toBeVisible({ timeout: 5_000 });
    await expect(banner).toContainText(
      'We use cookies to improve your experience and measure our store.',
    );

    // Not modal: the page behind stays usable.
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.waitForTimeout(500); // the slide-in
    const box = (await banner.boundingBox())!;
    if (info.project.name === 'mobile') {
      // A bar right above the tab bar.
      const tabBar = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(tabBar.y + 1);
      expect(box.width).toBeGreaterThan(380);
    } else {
      // A card bottom-left, at most 420px wide.
      expect(box.x).toBeLessThan(40);
      expect(box.width).toBeLessThanOrEqual(420);
    }

    await banner.getByRole('button', { name: 'Only necessary' }).click();
    await expect(banner).toBeHidden();
    expect(await consentCookie(page)).toMatchObject({
      necessary: true,
      analytics: false,
      marketing: false,
    });

    await page.reload();
    await page.waitForTimeout(1_800);
    await expect(page.getByRole('region', { name: 'Cookie consent' })).toHaveCount(0);
  });

  test('preferences dialog saves per-category choices; the footer link reopens it', async ({
    page,
  }) => {
    await page.goto('/');
    const banner = page.getByRole('region', { name: 'Cookie consent' });
    await banner.getByRole('button', { name: 'Preferences' }).click();

    const dialog = page.getByRole('dialog', { name: 'Cookie preferences' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('switch', { name: 'Necessary' })).toBeDisabled();
    await expect(dialog.getByRole('switch', { name: 'Necessary' })).toBeChecked();
    await dialog.getByRole('switch', { name: 'Analytics' }).click();
    await dialog.getByRole('button', { name: 'Save choices' }).click();
    await expect(dialog).toBeHidden();
    await expect(banner).toBeHidden();
    expect(await consentCookie(page)).toMatchObject({ analytics: true, marketing: false });

    await page.getByRole('contentinfo').getByRole('button', { name: 'Cookie preferences' }).click();
    await expect(dialog).toBeVisible();
    // Opens on the stored choice.
    await expect(dialog.getByRole('switch', { name: 'Analytics' })).toBeChecked();
    await expect(dialog.getByRole('switch', { name: 'Marketing' })).not.toBeChecked();
  });
});

test.describe('offline', () => {
  test('banner while offline; wishlist and bag refuse changes; "Back online" after', async ({
    page,
    context,
  }) => {
    await page.goto('/shop/kurti');
    await page.waitForLoadState('networkidle');
    const button = heart(kurtiCards(page).first());
    await expect(button).toHaveAttribute('aria-pressed', 'false');

    // The toaster loads on the first interaction; offline it could not be fetched.
    await page.evaluate(() => window.dispatchEvent(new Event('scroll')));
    await expect(page.getByRole('region', { name: /Notifications/ })).toBeAttached();
    await context.setOffline(true);
    await expect(page.getByText('You’re offline — some actions may not work')).toBeVisible();

    await button.click();
    await expect(page.getByText('Your wishlist hasn’t changed.', { exact: false })).toBeVisible();
    await expect(button).toHaveAttribute('aria-pressed', 'false');

    await context.setOffline(false);
    await expect(page.getByText('Back online', { exact: true })).toBeVisible();
    await expect(page.getByText('You’re offline — some actions may not work')).toBeHidden();

    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('toasts', () => {
  test('mobile: toasts sit above the bottom bar', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'Bottom bars are mobile only');

    // Listing: the Filter / Sort bar.
    await page.goto('/shop/kurti');
    await page.waitForLoadState('networkidle');
    const bar = page.getByRole('button', { name: /^Filter/ }).locator('xpath=..');
    const barBox = (await bar.boundingBox())!;
    const height = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--bottom-ui-height'),
    );
    expect(parseFloat(height)).toBeCloseTo(barBox.height, 0);

    await heart(kurtiCards(page).first()).click();
    const toast = page.locator('[data-sonner-toast]').filter({ hasText: 'Saved to wishlist' });
    await expect(toast).toBeVisible();
    await page.waitForTimeout(500); // the enter animation
    const toastBox = (await toast.boundingBox())!;
    expect(toastBox.y + toastBox.height).toBeLessThanOrEqual(barBox.y);

    // Home: the tab bar.
    await page.goto('/wishlist');
    const tabBar = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!;
    await page.getByRole('button', { name: 'Remove from wishlist' }).first().click();
    const removed = page
      .locator('[data-sonner-toast]')
      .filter({ hasText: 'Removed from wishlist' });
    await expect(removed).toBeVisible();
    await page.waitForTimeout(500);
    const removedBox = (await removed.boundingBox())!;
    expect(removedBox.y + removedBox.height).toBeLessThanOrEqual(tabBar.y);
  });
});

test.describe('errors and loading', () => {
  test('a forced render error shows the storefront error page with the site chrome', async ({
    page,
  }) => {
    await page.goto('/styleguide/states/error-demo?throw=1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Something went wrong');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(page.locator('#main').getByRole('link', { name: 'Back to home' })).toHaveAttribute(
      'href',
      '/',
    );
    // The header is still there to navigate away.
    await expect(page.getByRole('banner')).toBeVisible();
  });

  test('a slow navigation shows the 2px route progress bar', async ({ page }) => {
    // Every request for the next page is slow, its prefetch included.
    await page.route(
      (url) => url.pathname === '/shop/saree',
      async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 2_000));
        await route.continue().catch(() => {});
      },
    );
    await page.goto('/this-page-does-not-exist');
    // Hydrated (the toaster mounts on the first interaction): the router will handle clicks.
    // Repeated until it lands: before hydration nothing is listening yet.
    await expect(async () => {
      await page.evaluate(() => window.dispatchEvent(new Event('scroll')));
      await expect(page.getByRole('region', { name: /Notifications/ })).toBeAttached({
        timeout: 1_000,
      });
    }).toPass({ timeout: 20_000 });
    await page.locator('#main').getByRole('link', { name: 'Saree', exact: true }).click();
    const bar = page.locator('[data-route-progress="loading"]');
    await expect(bar).toBeAttached();
    expect((await bar.boundingBox())!).toMatchObject({ y: 0, height: 2 });
    await expect(page).toHaveURL(/\/shop\/saree/, { timeout: 10_000 });
    await expect(page.locator('[data-route-progress]')).toHaveCount(0, { timeout: 5_000 });
  });

  test('a slow page load shows its loading skeleton', async ({ page }) => {
    await page.goto('/this-page-does-not-exist');
    // Let the collection links prefetch their loading state, then slow the page itself.
    await page.waitForLoadState('networkidle');
    await page.route(
      (url) => url.pathname === '/shop/saree',
      async (route) => {
        if (!route.request().headers()['next-router-prefetch']) {
          await new Promise((resolve) => setTimeout(resolve, 2_000));
        }
        await route.continue().catch(() => {});
      },
    );
    await page.locator('#main').getByRole('link', { name: 'Saree', exact: true }).click();
    await expect(page.getByRole('status', { name: 'Loading products' }).first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: /Saree/ })).toBeVisible({
      timeout: 10_000,
    });
  });

  test('/styleguide/states is noindex and lists every state group', async ({ page }) => {
    await page.goto('/styleguide/states');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    for (const name of [
      'Skeleton primitives',
      'Page skeletons (loading.tsx)',
      'Empty states',
      'Error panels',
      'Banners',
      'Consent, confirmations and toasts',
    ]) {
      await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
    }
  });
});
