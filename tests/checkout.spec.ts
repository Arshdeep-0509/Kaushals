import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* Checkout preview (USE_MOCK_DATA) and the handoff from the bag, at every breakpoint. */

async function bagWithOnePiece(page: Page) {
  await page.goto('/products/kurti-green-linen-04?size=s'); // ₹3,295
  await page.waitForLoadState('networkidle');
  const add = page
    .getByRole('region', { name: 'Product details' })
    .getByRole('button', { name: /^Add to bag$/i });
  await add.scrollIntoViewIfNeeded();
  await add.click();
  await page.waitForTimeout(800);
}

async function toCheckout(page: Page) {
  await page.goto('/cart');
  await page.waitForLoadState('networkidle');
  await page
    .getByRole('button', { name: /^(Proceed to checkout|Checkout)$/ })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL('**/checkout');
  await page.waitForLoadState('networkidle');
}

test.describe('checkout preview', () => {
  test('own minimal chrome; summary bar per breakpoint', async ({ page }, info) => {
    await bagWithOnePiece(page);
    await toCheckout(page);
    await expect(page).toHaveTitle(/Checkout/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.getByRole('link', { name: 'Back to bag' })).toHaveAttribute('href', '/cart');
    await expect(page.getByRole('contentinfo')).toHaveCount(0); // no site footer
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0); // no tab bar

    const toggle = page.getByRole('button', { name: /order summary/ });
    if (info.project.name === 'desktop') {
      await expect(toggle).toBeHidden();
      await expect(page.getByRole('complementary', { name: 'Order summary' })).toContainText('INR');
    } else {
      // Tablet opens it by default, mobile keeps it closed.
      const open = info.project.name === 'tablet';
      await expect(toggle).toHaveAttribute('aria-expanded', String(open));
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', String(!open));
    }
    if (info.project.name === 'mobile') {
      await expect(page.getByRole('button', { name: '[Wallet 1]' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Pay now · ₹ 3,295' })).toBeVisible();
    }
  });

  test('validates, autofills from the PIN, places an order and empties the bag', async ({
    page,
  }, info) => {
    const mobile = info.project.name === 'mobile';
    await bagWithOnePiece(page);
    await toCheckout(page);

    const pay = page.getByRole('button', { name: /^Pay now/ });
    await pay.click();
    await expect(
      page.getByText('Enter an email address or a 10-digit mobile number.'),
    ).toBeVisible();
    await expect(page.getByText('Enter a 6-digit PIN code.')).toBeVisible();
    await expect(page.getByLabel('Email or mobile number')).toBeFocused();

    await page.getByLabel('Email or mobile number').fill('ananya@example.com');
    if (mobile) {
      await page.getByLabel('Full name').fill('Ananya Rao');
    } else {
      await page.getByLabel('First name').fill('Ananya');
      await page.getByLabel('Last name').fill('Rao');
    }
    await page.getByLabel('PIN code').fill('560001');
    await expect(page.getByLabel('City')).toHaveValue('Bengaluru');
    await expect(page.getByLabel('State')).toHaveValue('Karnataka');
    await page.getByLabel('Address', { exact: true }).fill('12 MG Road');
    await page.getByLabel('Phone').fill('98765 43210');
    await page.getByRole('radio', { name: 'Cash on delivery' }).click();

    await pay.click();
    await expect(page.getByRole('button', { name: /Processing/ })).toBeVisible();
    await page.waitForURL(/\/checkout\/thank-you\?order=/, { timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Thank you, Ananya' })).toBeVisible();
    await expect(page.getByText(/Order #\d{4} is confirmed/)).toBeVisible();
    await expect(page.getByText('Bengaluru, Karnataka 560001')).toBeVisible();
    await expect(page.getByText('Payment: Cash on delivery')).toBeVisible();
    await expect(page.getByRole('link', { name: 'View order' })).toHaveAttribute(
      'href',
      /\/account\/orders\//,
    );

    // The bag is empty now, also after a reload.
    await page.goto('/cart');
    await expect(page.getByRole('heading', { name: 'Your bag is empty' })).toBeVisible();
  });

  test('an empty bag cannot check out', async ({ page }) => {
    await page.goto('/checkout');
    await expect(page).toHaveURL(/\/cart$/);
    await expect(page.getByRole('heading', { name: 'Your bag is empty' })).toBeVisible();
  });

  test('no axe violations', async ({ page }) => {
    await bagWithOnePiece(page);
    await toCheckout(page);
    // Wait for the streamed form (its h1 and first section) before auditing.
    await expect(page.getByRole('heading', { level: 1, name: 'Checkout' })).toBeAttached();
    await expect(page.getByRole('heading', { name: 'Contact' })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
});
