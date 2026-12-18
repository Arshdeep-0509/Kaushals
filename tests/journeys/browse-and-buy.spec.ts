import { expect, test } from '@playwright/test';

import { closeBag, isMobile, productPanel, signInAs, uniqueEmail } from '../helpers';

/*
 * Journey 1: home -> category tile -> filter Ivory + M -> sort price low-high -> product ->
 * colour + size -> add to bag -> bag -> WELCOME10 -> checkout preview (PIN autofill) -> pay
 * -> thank-you -> the order is in the account.
 */
test('browse and buy', async ({ page }, info) => {
  test.slow();
  const project = info.project.name;
  const mobile = isMobile(project);
  const email = uniqueEmail('buyer');

  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page
    .locator('section[aria-labelledby="home-categories"]')
    .locator('a[href="/shop/kurti"]')
    .click();
  await expect(page).toHaveURL(/\/shop\/kurti$/);
  await page.waitForLoadState('networkidle');

  // Filter Ivory + M, the way each breakpoint offers it.
  if (project === 'desktop') {
    const sidebar = page.getByRole('complementary', { name: 'Filters' });
    await sidebar.getByRole('checkbox', { name: /Ivory/ }).click();
    await expect(page).toHaveURL(/colour=ivory/);
    await sidebar.getByRole('button', { name: /^M\b/ }).click();
  } else if (project === 'tablet') {
    await page.getByRole('button', { name: /^Filters/ }).click();
    const drawer = page.getByRole('dialog');
    await drawer.getByRole('checkbox', { name: /^Ivory/ }).click();
    await drawer.getByRole('button', { name: /^Size/ }).click();
    await drawer.getByRole('button', { name: /^M\b/ }).click();
    await drawer.getByRole('button', { name: /^Show \d+ pieces?/ }).click();
  } else {
    await page.getByRole('button', { name: /^Filter(?!s)/ }).click();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('checkbox', { name: /^Ivory/ }).click();
    await sheet.getByRole('tab', { name: /^Size/ }).click();
    await sheet.getByRole('button', { name: /^M\b/ }).click();
    await sheet.getByRole('button', { name: /^Apply/ }).click();
  }
  await expect(page).toHaveURL(/\?colour=ivory&size=m$/);

  // Sort: price low to high.
  if (mobile) {
    await page.getByRole('button', { name: 'Sort', exact: true }).click();
    await page.getByRole('dialog').getByRole('radio', { name: 'Price: Low to High' }).click();
  } else {
    await page.getByRole('combobox', { name: /Sort/ }).click();
    await page.getByRole('option', { name: 'Price: Low to High' }).click();
  }
  await expect(page).toHaveURL(/colour=ivory&size=m&sort=price-asc$/);
  await page.waitForLoadState('networkidle');

  // The cheapest matching piece.
  await page
    .getByRole('region', { name: 'Kurti products' })
    .locator('ul.grid > li')
    .first()
    .getByRole('link')
    .first()
    .click();
  await page.waitForURL(/\/products\//);
  await page.waitForLoadState('networkidle');

  const panel = productPanel(page);
  await panel
    .getByRole('radiogroup', { name: /Colour/ })
    .getByRole('radio', { name: 'Ivory' })
    .click();
  await panel
    .getByRole('radiogroup', { name: /size/i })
    .getByRole('radio', { name: 'M', exact: true })
    .click();
  const add = panel.getByRole('button', { name: /^Add to bag$/i });
  await add.scrollIntoViewIfNeeded();
  await add.click();
  if (mobile) {
    await expect(page.getByText('Added to bag')).toBeVisible();
  } else {
    await closeBag(page);
  }

  // Bag: WELCOME10.
  await page.goto('/cart');
  await page.waitForLoadState('networkidle');
  if (mobile) await page.getByRole('button', { name: 'Apply discount code' }).click();
  const codeScope = mobile
    ? page.getByRole('region', { name: 'Bag items' })
    : page.getByRole('complementary', { name: 'Order Summary' });
  await codeScope.getByRole('textbox', { name: 'Discount code' }).fill('WELCOME10');
  await codeScope.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(codeScope.getByRole('list', { name: 'Applied codes' })).toContainText('WELCOME10');

  // Checkout preview.
  await page
    .getByRole('button', { name: /^(Proceed to checkout|Checkout)$/ })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL('**/checkout');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Email or mobile number').fill(email);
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
  await page.getByRole('button', { name: /^Pay now/ }).click();

  await page.waitForURL(/\/checkout\/thank-you\?order=/, { timeout: 20_000 });
  const confirmed = page.getByText(/Order #\d{4} is confirmed/);
  await expect(confirmed).toBeVisible();
  const number = /#(\d{4})/.exec((await confirmed.textContent()) ?? '')?.[1];
  expect(number).toBeTruthy();

  // The account shows it.
  await signInAs(page, email, '/account/orders');
  await expect(
    page.locator('main').getByText(`#${number}`).filter({ visible: true }).first(),
  ).toBeVisible();
});
