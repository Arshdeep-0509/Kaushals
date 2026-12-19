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

    await page
      .getByRole('link', { name: /^(All orders|Orders)$/ })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/account\/orders$/);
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
    await page.getByRole('textbox', { name: 'Phone' }).fill('9876543210');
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

  test('order: tracker, invoice, buy again, and a banner for returned orders', async ({
    page,
  }, info) => {
    const mobile = info.project.name === 'mobile';
    await signIn(page, 'ananya', '/account/orders');
    await main(page)
      .getByRole('link', { name: mobile ? /Order #1047/ : 'View order #1047' })
      .filter({ visible: true })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Order #1047' })).toBeVisible();

    const tracker = page.getByRole('region', { name: 'Delivery progress' });
    await expect(tracker.getByRole('listitem')).toHaveCount(4);
    await expect(tracker.locator('[aria-current="step"]')).toContainText('Shipped, done');
    await expect(tracker).toContainText(/Expected by \d{2} \w{3} · \[Courier\] · AWB/);
    const track = tracker.getByRole('link', { name: /Track shipment/ });
    await expect(track).toHaveAttribute('target', '_blank');
    const steps = await tracker
      .getByRole('listitem')
      .evaluateAll((items) => items.map((el) => el.getBoundingClientRect().toJSON()));
    if (mobile) {
      expect(steps[1].y).toBeGreaterThan(steps[0].y); // a vertical timeline
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    } else {
      expect(steps[1].y).toBe(steps[0].y); // four across
    }
    const help = page
      .getByRole('link', { name: mobile ? 'Get help' : 'Need help?' })
      .filter({ visible: true });
    await expect(help).toHaveAttribute('href', '/pages/contact?order=1047');

    // Invoice: a bare page in a new tab.
    await page.waitForLoadState('networkidle');
    const [invoice] = await Promise.all([
      page.waitForEvent('popup'),
      page
        .getByRole('link', { name: /Download invoice/ })
        .filter({ visible: true })
        .click(),
    ]);
    await expect(invoice.getByRole('heading', { name: 'Invoice' })).toBeVisible();
    await expect(invoice.getByRole('article')).toContainText('Order #1047');
    await expect(invoice.getByRole('contentinfo')).toHaveCount(0);
    await invoice.emulateMedia({ media: 'print' });
    await expect(invoice.getByRole('button', { name: /Print/ })).toBeHidden();
    await invoice.close();

    await page
      .getByRole('button', { name: /^Buy again/ })
      .last()
      .click();
    await expect(page.getByText('Added to bag')).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.cookie))
      .toContain('kaushals_cart_count=1');

    await page.goto('/account/orders/mock-1044');
    await expect(page.getByRole('region', { name: 'Order status' })).toContainText(
      'This order was returned',
    );
    await expect(page.getByRole('region', { name: 'Delivery progress' })).toHaveCount(0);

    await page.goto('/account/orders/not-mine');
    await expect(page.getByRole('heading', { level: 1, name: 'Order not found' })).toBeVisible();
    if (mobile) await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  });

  test('addresses: validate, add with PIN autofill, set default, edit, delete', async ({
    page,
  }) => {
    await signIn(page, 'ananya', '/account/addresses');
    await page.waitForLoadState('networkidle');
    const cards = main(page)
      .getByRole('listitem')
      .filter({ has: page.locator('address') });
    await expect(cards).toHaveCount(2);

    const add = page.getByRole('button', { name: 'Add new address' });
    await add.click();
    const sheet = page.getByRole('dialog', { name: 'Add new address' });
    await sheet.getByRole('button', { name: 'Save address' }).click();
    await expect(sheet.getByText('Enter your first name.')).toBeVisible();
    await expect(sheet.getByText('Enter a 6-digit PIN code.')).toBeVisible();
    await expect(sheet.getByLabel('First name')).toBeFocused();

    await sheet.getByLabel('First name').fill('Meera');
    await sheet.getByLabel('Last name').fill('Iyer');
    await sheet.getByLabel('Phone').fill('+91 98765 43210');
    await sheet.getByLabel('PIN code').fill('600001');
    await expect(sheet.getByLabel('City')).toHaveValue('Chennai');
    await expect(sheet.getByLabel('State')).toHaveValue('Tamil Nadu');
    await sheet.getByLabel('Address line 1').fill('7 Beach Road');
    await sheet.getByRole('button', { name: 'Save address' }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByText('Address added')).toBeVisible();
    await expect(cards).toHaveCount(3);
    const mine = cards.filter({ hasText: '7 Beach Road' });
    await expect(mine).toContainText('Chennai, Tamil Nadu 600001');
    await expect(mine).toContainText('+91 9876543210');

    await mine.getByRole('button', { name: /^Set as default/ }).click();
    await expect(mine.getByText('Default', { exact: true })).toBeVisible();
    await expect(cards.getByText('Default', { exact: true })).toHaveCount(1);
    await expect(page.getByText('Default address changed')).toBeVisible();

    await mine.getByRole('button', { name: /^Edit/ }).click();
    const edit = page.getByRole('dialog', { name: 'Edit address' });
    await expect(edit.getByLabel('Address line 1')).toHaveValue('7 Beach Road');
    await expect(edit.getByLabel('Make this my default')).toBeDisabled();
    await edit.getByLabel('Address line 1').fill('9 Beach Road');
    await edit.getByRole('button', { name: 'Save address' }).click();
    const edited = cards.filter({ hasText: '9 Beach Road' });
    await expect(edited).toHaveCount(1);

    // The overview follows, and it all survives a reload.
    await page.goto('/account');
    await expect(main(page).getByText('9 Beach Road').filter({ visible: true })).toHaveCount(1);
    await page.goto('/account/addresses');
    await page.waitForLoadState('networkidle');

    await edited.getByRole('button', { name: /^Delete/ }).click();
    const confirm = page.getByRole('alertdialog', { name: 'Delete this address?' });
    await expect(confirm).toContainText('9 Beach Road');
    await confirm.getByRole('button', { name: 'Delete address' }).click();
    await expect(cards).toHaveCount(2);
    await expect(page.getByText('Address deleted')).toBeVisible();
    await expect(cards.first().getByText('Default', { exact: true })).toBeVisible();
    await expect(add).toBeFocused();
  });

  test('a new customer adds a first address, which becomes the default', async ({ page }) => {
    await signIn(page, 'new', '/account/addresses');
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('No saved addresses yet')).toBeVisible();
    await page.getByRole('button', { name: 'Add new address' }).click();
    const sheet = page.getByRole('dialog', { name: 'Add new address' });
    await expect(sheet.getByLabel('Make this my default')).toBeChecked();
  });

  test('profile: a new name shows everywhere; preferences stay switched', async ({
    page,
  }, info) => {
    const mobile = info.project.name === 'mobile';
    const address = await signIn(page, 'ananya', '/account/profile');
    await page.waitForLoadState('networkidle');
    const save = page.getByRole('button', { name: 'Save changes' });
    await expect(save).toBeDisabled();
    await expect(page.getByRole('textbox', { name: 'Email', exact: true })).toHaveValue(address);
    await expect(page.getByRole('textbox', { name: 'Email', exact: true })).not.toBeEditable();

    await page.getByRole('textbox', { name: 'Phone' }).fill('123');
    await page.getByRole('textbox', { name: 'First name' }).fill('Anaya');
    await save.click();
    await expect(page.getByText('Enter a 10-digit mobile number.')).toBeVisible();
    await page.getByRole('textbox', { name: 'Phone' }).fill('9123456780');
    await save.click();
    await expect(page.getByText('Profile updated')).toBeVisible();
    await expect(save).toBeDisabled();

    const marketing = page.getByRole('switch', { name: /Email me about new collections/ });
    await expect(marketing).not.toBeChecked();
    await marketing.click();
    await expect(marketing).toBeChecked();
    await expect(page.getByText('Preferences saved')).toBeVisible();

    if (mobile) await page.getByRole('link', { name: 'My account' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Hello, Anaya' })).toBeVisible();
    await page.goto('/account/profile');
    await expect(marketing).toBeChecked();
    await expect(page.getByRole('textbox', { name: 'Phone' })).toHaveValue('9123456780');
    await page.waitForLoadState('networkidle');

    // The name is still there after signing in again.
    await page.getByRole('button', { name: 'Sign out of all devices' }).click();
    await expect(page).toHaveURL(/:\d+\/$/);
    await page.goto('/account/login');
    await page.waitForLoadState('networkidle');
    await page.getByLabel('Email address').fill(address);
    await page.getByRole('button', { name: 'Send code' }).click();
    await expect(page.getByLabel('Digit 1 of 6')).toBeFocused();
    await page.keyboard.type('000000');
    await expect(page.getByRole('heading', { level: 1, name: 'Hello, Anaya' })).toBeVisible();
  });

  test('has no axe violations', async ({ page }) => {
    test.slow(); // signs in, then audits six pages
    await signIn(page);
    for (const path of [
      '/account',
      '/account/orders',
      '/account/orders/mock-1047',
      '/account/orders/mock-1047/invoice',
      '/account/addresses',
      '/account/profile',
    ]) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await expect(page.getByRole('status', { name: /^Loading/ })).toHaveCount(0);
      const { violations } = await new AxeBuilder({ page }).include('main').analyze();
      expect(violations.map((v) => `${path} ${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    }
  });
});
