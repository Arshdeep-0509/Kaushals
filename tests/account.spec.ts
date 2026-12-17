import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* The signed-in account area: overview, orders, navigation between sections, sign out. */

let serial = 0;
const email = (prefix: string) =>
  `${prefix}.${Date.now().toString(36)}${process.pid}x${serial++}@example.com`;

async function signIn(page: Page, prefix = 'ananya', next = '/account') {
  const address = email(prefix);
  await page.goto(`/account/login?next=${next}`);
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Email address').fill(address);
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByLabel('Digit 1 of 6')).toBeFocused();
  await page.keyboard.type('000000');
  await expect(page).toHaveURL(new RegExp(`${next}$`));
  return address;
}

const main = (page: Page) => page.locator('main');
const nav = (page: Page) => main(page).getByRole('navigation', { name: 'Account' });

test.describe('account', () => {
  test('sign in, overview, every section, orders, sign out', async ({ page }, info) => {
    const mobile = info.project.name === 'mobile';
    const address = await signIn(page);
    await expect(page).toHaveTitle(/^My account/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.getByRole('heading', { level: 1, name: 'Hello, Ananya' })).toBeVisible();

    if (mobile) {
      await expect(main(page).getByText(address).filter({ visible: true })).toHaveCount(1);
      await expect(main(page).getByRole('link', { name: /Order #\d+/ })).toHaveCount(3);
      await expect(
        page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Account' }),
      ).toHaveAttribute('aria-current', 'page');
    } else {
      for (const title of ['Recent order', 'Default address', 'Wishlist', 'Need help?']) {
        await expect(main(page).getByRole('heading', { name: title })).toBeVisible();
      }
      await expect(nav(page).getByRole('link', { name: 'Overview' })).toHaveAttribute(
        'aria-current',
        'page',
      );
    }

    for (const [label, path, title] of [
      ['Addresses', '/account/addresses', 'Addresses'],
      ['Profile', '/account/profile', 'Profile'],
      ['Orders', '/account/orders', mobile ? 'Orders' : 'Order history'],
    ] as const) {
      await nav(page).getByRole('link', { name: label }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
      if (mobile && label !== 'Orders') {
        await page.getByRole('link', { name: 'My account' }).click();
        await expect(page).toHaveURL(/\/account$/);
      } else if (!mobile) {
        await expect(nav(page).getByRole('link', { name: label })).toHaveAttribute(
          'aria-current',
          'page',
        );
      }
    }

    if (mobile) {
      const orders = main(page).getByRole('link', { name: /Order #\d+/ });
      await expect(orders).toHaveCount(6);
      await page.getByRole('button', { name: 'Returns' }).click();
      await expect(orders).toHaveCount(1);
      await expect(orders).toContainText('Returned');
      await page.getByRole('button', { name: 'In progress' }).click();
      await expect(orders).toHaveCount(3);
      await page.getByRole('button', { name: 'All', exact: true }).click();
      await orders.first().click();
    } else {
      const rows = page.getByRole('row');
      await expect(rows).toHaveCount(7);
      await expect(rows.nth(2)).toContainText('Shipped');
      await expect(page.getByRole('button', { name: 'Load more orders' })).toHaveCount(0);
      const view = page.getByRole('link', { name: 'View order #1048' });
      expect((await view.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await view.click();
    }
    await expect(page).toHaveURL(/\/account\/orders\/mock-1048$/);
    await expect(page.getByRole('heading', { name: 'Order #1048' })).toBeVisible();

    if (mobile) await page.getByRole('link', { name: 'My account' }).click();
    await main(page).getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/:\d+\/$/);
    await expect(page.getByText('You’ve signed out')).toBeVisible();
    await page.goto('/account/orders');
    await expect(page).toHaveURL(/\/account\/login\?next=%2Faccount%2Forders$/);
  });

  test('load more: 10 orders at a time', async ({ page }) => {
    await signIn(page, 'many', '/account/orders');
    const orders = main(page)
      .getByRole('link', { name: /^View order #|Order #/ })
      .filter({ visible: true });
    const more = page.getByRole('button', { name: 'Load more orders' });
    await expect(orders).toHaveCount(10);
    await more.click();
    await expect(orders).toHaveCount(20);
    await more.click();
    await expect(orders).toHaveCount(24);
    await expect(more).toHaveCount(0);
  });

  test('a new customer sees the empty states', async ({ page }) => {
    await signIn(page, 'new', '/account/orders');
    await expect(main(page).getByText('No orders yet')).toBeVisible();
    await expect(main(page).getByRole('link', { name: 'Start shopping' })).toHaveAttribute(
      'href',
      '/shop',
    );
    await page.goto('/account');
    await expect(
      main(page).getByText('No address saved yet.').filter({ visible: true }),
    ).toHaveCount(1);
  });

  test('an order placed in the checkout preview shows up, and only for its customer', async ({
    page,
  }) => {
    test.slow();
    await signIn(page, 'riya');
    await page.goto('/products/kurti-green-linen-04?size=s');
    await page.waitForLoadState('networkidle');
    const add = page
      .getByRole('region', { name: 'Product details' })
      .getByRole('button', { name: /^Add to bag$/i });
    await add.scrollIntoViewIfNeeded();
    await add.click();
    await expect
      .poll(() => page.evaluate(() => document.cookie))
      .toContain('kaushals_cart_count=1');
    await page.goto('/checkout');
    await page.waitForLoadState('networkidle');
    const fullName = page.getByLabel('Full name');
    if (await fullName.isVisible()) await fullName.fill('Riya Sen');
    else {
      await page.getByLabel('First name').fill('Riya');
      await page.getByLabel('Last name').fill('Sen');
    }
    await page.getByLabel('PIN code').fill('560001');
    await expect(page.getByLabel('City')).toHaveValue('Bengaluru');
    await page.getByLabel('Address', { exact: true }).fill('12 MG Road');
    await page.getByLabel('Phone').fill('9876543210');
    await page.getByRole('button', { name: /^Pay now/ }).click();
    await page.waitForURL(/thank-you/, { timeout: 15_000 });
    const number = (await page.getByText(/Order #\d{4} is confirmed/).textContent())!.match(
      /#(\d+)/,
    )![1];

    await page.getByRole('link', { name: 'View order' }).click();
    await expect(page.getByRole('heading', { name: `Order #${number}` })).toBeVisible();
    const url = page.url();
    await page.goto('/account/orders');
    await expect(
      main(page).getByText(`#${number}`).filter({ visible: true }).first(),
    ).toBeVisible();

    // Somebody else on the same device does not see it.
    await page.goto('/account');
    await page.waitForLoadState('networkidle');
    await main(page).getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/:\d+\/$/);
    await signIn(page, 'someone', '/account/orders');
    await expect(main(page).getByText('#1048').filter({ visible: true })).toBeVisible();
    await expect(main(page).getByText(`#${number}`)).toHaveCount(0);
    await page.goto(url);
    await expect(page.getByRole('heading', { name: 'Order not found' })).toBeVisible();
  });

  test('has no axe violations', async ({ page }) => {
    await signIn(page);
    for (const path of ['/account', '/account/orders', '/account/addresses', '/account/profile']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await expect(page.getByRole('status', { name: /^Loading/ })).toHaveCount(0);
      const { violations } = await new AxeBuilder({ page }).include('main').analyze();
      expect(violations.map((v) => `${path} ${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    }
  });
});
