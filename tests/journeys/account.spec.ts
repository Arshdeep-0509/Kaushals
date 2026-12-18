import { expect, test } from '@playwright/test';

import { isMobile, signIn } from '../helpers';

/*
 * Journey 4: sign in (code 000000) -> overview -> an order's tracker -> buy again -> add an
 * address with PIN autofill -> make it the default -> edit the profile -> sign out.
 */
test('account', async ({ page }, info) => {
  test.slow();
  const mobile = isMobile(info.project.name);
  const main = page.locator('main');

  await signIn(page, 'ananya', '/account');
  await expect(page.getByRole('heading', { level: 1, name: 'Hello, Ananya' })).toBeVisible();

  // Order detail and its tracker.
  await page.goto('/account/orders');
  await main
    .getByRole('link', { name: mobile ? /Order #1047/ : 'View order #1047' })
    .filter({ visible: true })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Order #1047' })).toBeVisible();
  const tracker = page.getByRole('region', { name: 'Delivery progress' });
  await expect(tracker.locator('[aria-current="step"]')).toContainText('Shipped');

  await page
    .getByRole('button', { name: /^Buy again/ })
    .last()
    .click();
  await expect(page.getByText('Added to bag')).toBeVisible();

  // A new address, from its PIN, made the default.
  await page.goto('/account/addresses');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Add new address' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add new address' });
  await sheet.getByLabel('First name').fill('Meera');
  await sheet.getByLabel('Last name').fill('Iyer');
  await sheet.getByLabel('Phone').fill('+91 98765 43210');
  await sheet.getByLabel('PIN code').fill('600001');
  await expect(sheet.getByLabel('City')).toHaveValue('Chennai');
  await expect(sheet.getByLabel('State')).toHaveValue('Tamil Nadu');
  await sheet.getByLabel('Address line 1').fill('7 Beach Road');
  await sheet.getByRole('button', { name: 'Save address' }).click();
  await expect(sheet).toBeHidden();
  const mine = main
    .getByRole('listitem')
    .filter({ has: page.locator('address') })
    .filter({ hasText: '7 Beach Road' });
  await mine.getByRole('button', { name: /^Set as default/ }).click();
  await expect(mine.getByText('Default', { exact: true })).toBeVisible();

  // Profile.
  await page.goto('/account/profile');
  await page.waitForLoadState('networkidle');
  await page.getByRole('textbox', { name: 'First name' }).fill('Anaya');
  await page.getByRole('textbox', { name: 'Phone' }).fill('9123456780');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Profile updated')).toBeVisible();

  // Sign out.
  if (mobile) await page.getByRole('link', { name: 'My account' }).click();
  await main
    .getByRole('button', { name: 'Sign out', exact: true })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.getByText('You’ve signed out')).toBeVisible();
});
