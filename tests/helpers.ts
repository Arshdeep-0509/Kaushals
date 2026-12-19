import { expect, type Page } from '@playwright/test';

/* Shared e2e helpers. */

let serial = 0;

/** A unique mock customer email. "new…" has no orders, "many…" has 24, others have a few. */
export const uniqueEmail = (prefix: string) =>
  `${prefix}.${Date.now().toString(36)}${process.pid}x${serial++}@example.com`;

/** Signs in with the mock master code (000000) and waits for `next`. */
export async function signIn(page: Page, prefix = 'ananya', next = '/account') {
  const address = uniqueEmail(prefix);
  await page.goto(`/account/login?next=${encodeURIComponent(next)}`);
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Email address').fill(address);
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByLabel('Digit 1 of 6')).toBeFocused();
  await page.keyboard.type('000000');
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[?]/g, '\\?')}$`));
  return address;
}

/** Waits until no route skeleton is showing. */
export async function settled(page: Page) {
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('status', { name: /^Loading/ })).toHaveCount(0);
}

export const isMobile = (project: string) => project === 'mobile';

/** Signs in as a given email (e.g. the one used at checkout). */
export async function signInAs(page: Page, address: string, next = '/account') {
  await page.goto(`/account/login?next=${encodeURIComponent(next)}`);
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Email address').fill(address);
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByLabel('Digit 1 of 6')).toBeFocused();
  await page.keyboard.type('000000');
  await expect(page).toHaveURL(new RegExp(`${next}$`));
}

/** md+: the bag drawer opened. Waits until it holds focus (Escape before that is lost). */
export async function closeBag(page: Page) {
  const drawer = page.getByRole('dialog', { name: /Your Bag/ });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Close bag' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
}

export const productPanel = (page: Page) => page.getByRole('region', { name: 'Product details' });
