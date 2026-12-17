import AxeBuilder from '@axe-core/playwright';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

/* Sign-in (email + code, mock), account route protection, and what follows the session. */

const MASTER = '000000';
let serial = 0;
/** A fresh address per call: codes are limited to 3 per email in 10 minutes. */
const newEmail = (name = 'ananya') =>
  `${name}.${Date.now().toString(36)}${process.pid}x${serial++}@example.com`;

const digit = (page: Page, n: number) => page.getByLabel(`Digit ${n} of 6`);

async function toCodeStep(page: Page, email: string) {
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Email address').fill(email);
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByRole('heading', { name: 'Check your inbox' })).toBeVisible();
  await expect(digit(page, 1)).toBeFocused();
}

async function signIn(page: Page, email = newEmail(), path = '/account/login') {
  await page.goto(path);
  await toCodeStep(page, email);
  await page.keyboard.type(MASTER); // the sixth digit submits
  await expect(page).not.toHaveURL(/\/account\/login/);
  return email;
}

const cookie = async (context: BrowserContext, name: string) =>
  (await context.cookies()).find((c) => c.name === name);

const wishlist = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    (JSON.parse(localStorage.getItem('kaushals:wishlist') ?? '[]') as { handle: string }[])
      .map((i) => i.handle)
      .sort(),
  );

const saveLocally = (page: Page, handle: string) =>
  page.evaluate(
    (h) =>
      localStorage.setItem(
        'kaushals:wishlist',
        JSON.stringify([{ handle: h, addedAt: new Date().toISOString() }]),
      ),
    handle,
  );

test.describe('sign in', () => {
  test('/account redirects to login and back; the session survives a reload; sign out', async ({
    page,
    context,
  }, info) => {
    await page.goto('/account');
    await expect(page).toHaveURL(/\/account\/login\?next=%2Faccount$/);
    await expect(page.getByText('Step 1 of 2')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    const email = newEmail();
    await toCodeStep(page, email);
    await expect(page.getByText('Step 2 of 2')).toBeVisible();
    await expect(page.getByText(email)).toBeVisible();
    await page.keyboard.type(MASTER);
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole('heading', { name: 'Hello, Ananya' })).toBeVisible();
    expect(await cookie(context, 'kaushals_session')).toMatchObject({
      httpOnly: true,
      sameSite: 'Lax',
    });

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Hello, Ananya' })).toBeVisible();
    if (info.project.name === 'desktop') {
      await expect(page.getByRole('banner').getByRole('link', { name: 'Account' })).toHaveAttribute(
        'href',
        '/account',
      );
    } else {
      await page.getByRole('button', { name: 'Open menu' }).click();
      const menu = page.getByRole('dialog', { name: 'Menu' });
      await expect(menu.getByRole('link', { name: 'Hello, Ananya' })).toHaveAttribute(
        'href',
        '/account',
      );
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
    }

    // Signed in: the login page is skipped, and cannot be used to leave the site.
    await page.goto('/account/login?next=https://example.org');
    await expect(page).toHaveURL(/\/account$/);

    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/:\d+\/$/);
    await expect(page.getByText('You’ve signed out')).toBeVisible();
    expect(await cookie(context, 'kaushals_session')).toBeUndefined();
    await page.goto('/account/orders/123?from=email');
    await expect(page).toHaveURL(/login\?next=%2Faccount%2Forders%2F123%3Ffrom%3Demail$/);
  });

  test('a forged session cookie is refused', async ({ page, context, baseURL }) => {
    await context.addCookies([
      { name: 'kaushals_session', value: 'eyJhbGciOiJub25lIn0.e30.', url: baseURL! },
      { name: 'kaushals_signed_in', value: '1', url: baseURL! },
    ]);
    await page.goto('/account');
    await expect(page).toHaveURL(/\/account\/login/);
  });

  test('errors: invalid email, wrong code, and a new code after 5 wrong ones', async ({ page }) => {
    await page.goto('/account/login');
    await page.waitForLoadState('networkidle');
    await page.getByLabel('Email address').fill('not-an-email');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await expect(page.getByLabel('Email address')).toBeFocused();

    await toCodeStep(page, newEmail());
    for (let i = 1; i < 5; i++) {
      await page.keyboard.type('111111');
      await expect(page.getByText('That code didn’t match. Try again.')).toBeVisible();
      await expect(digit(page, 1)).toHaveValue('');
      await expect(digit(page, 1)).toBeFocused();
      await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
    }
    await page.keyboard.type('111111');
    await expect(page.getByText('Too many wrong codes.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeDisabled();

    await page.getByRole('button', { name: 'Resend code' }).click();
    await expect(page.getByText('Resend in 0:')).toBeVisible();
    await expect(digit(page, 1)).toBeFocused();
    await page.keyboard.type(MASTER);
    await expect(page).toHaveURL(/\/account$/);
  });

  test('code boxes: autofill, paste, Backspace and arrows; Change goes back', async ({ page }) => {
    await page.goto('/account/login');
    const email = newEmail();
    await toCodeStep(page, email);
    await expect(digit(page, 1)).toHaveAttribute('autocomplete', 'one-time-code');
    await expect(digit(page, 1)).toHaveAttribute('inputmode', 'numeric');
    expect(await digit(page, 1).getAttribute('maxlength')).toBeNull(); // would cut autofill

    await page.keyboard.type('12');
    await expect(digit(page, 3)).toBeFocused();
    await page.keyboard.press('Backspace');
    await expect(digit(page, 2)).toBeFocused();
    await expect(digit(page, 2)).toHaveValue('');
    await page.keyboard.press('ArrowLeft');
    await expect(digit(page, 1)).toBeFocused();
    await page.keyboard.type('9'); // replaces the 1
    await expect(digit(page, 1)).toHaveValue('9');

    await page.getByRole('button', { name: 'Change email address' }).click();
    await expect(page.getByLabel('Email address')).toBeFocused();
    await expect(page.getByLabel('Email address')).toHaveValue(email);

    await page.keyboard.press('Enter');
    await expect(digit(page, 1)).toBeFocused();
    // A paste into any box fills all six and signs in.
    await digit(page, 4).evaluate((el) => {
      const data = new DataTransfer();
      data.setData('text', ' 000-000 ');
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true }));
    });
    await expect(page).toHaveURL(/\/account$/);
  });

  test('one-time-code autofill into the first box signs in', async ({ page }) => {
    await page.goto('/account/login');
    await toCodeStep(page, newEmail());
    await digit(page, 1).fill(MASTER);
    await expect(page).toHaveURL(/\/account$/);
  });

  test('has no axe violations on either step', async ({ page }) => {
    await page.goto('/account/login');
    await page.waitForLoadState('networkidle');
    const check = async () => {
      const { violations } = await new AxeBuilder({ page }).include('main').analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    };
    await check();
    await toCodeStep(page, newEmail());
    await expect(page.locator('main form').locator('..')).toHaveCSS('opacity', '1');
    await check();
  });
});

test.describe('signed-in integrations', () => {
  test('wishlist: merged on sign-in, saved on change, private to each account', async ({
    page,
    browser,
  }) => {
    test.slow(); // five sign-ins and sign-outs on two devices
    const email = newEmail('meera');
    await page.goto('/wishlist');
    await expect(
      page.locator('main').getByText('Sign in to keep your wishlist').filter({ visible: true }),
    ).toBeVisible();
    await saveLocally(page, 'kurti-ivory-chanderi-01');
    await signIn(page, email, '/account/login?next=/wishlist');
    await expect(page).toHaveURL(/\/wishlist$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('(1 piece)');
    await expect(
      page.getByText('Sign in to keep your wishlist').filter({ visible: true }),
    ).toHaveCount(0);

    // Another device with its own saved piece: both end up in the list.
    const other = await browser.newContext();
    const second = await other.newPage();
    await second.goto('/account/login');
    await saveLocally(second, 'saree-white-cotton-06');
    await signIn(second, email);
    expect(await wishlist(second)).toEqual(['kurti-ivory-chanderi-01', 'saree-white-cotton-06']);

    // A change there is saved to the account; signing out clears that device.
    await second.goto('/wishlist');
    await expect(second.getByRole('heading', { level: 1 })).toContainText('(2 pieces)');
    await second.waitForLoadState('networkidle');
    await second.getByRole('button', { name: 'Remove from wishlist' }).last().click();
    await expect(second.getByRole('heading', { level: 1 })).toContainText('(1 piece)');
    const kept = await wishlist(second);
    expect(kept).toEqual(['saree-white-cotton-06']);

    // The first device picks that up on its next load, and signing out of it (with nothing
    // changed there) leaves the account's list alone.
    await expect(async () => {
      await page.reload();
      await expect.poll(() => wishlist(page), { timeout: 4000 }).toEqual(kept);
    }).toPass({ timeout: 30_000 });
    await second.goto('/account');
    await second.waitForLoadState('networkidle');
    await second.getByRole('button', { name: 'Sign out' }).click();
    await expect(second.getByText('You’ve signed out')).toBeVisible();
    expect(await wishlist(second)).toEqual([]);

    // Somebody else on the same device starts empty; the first customer gets the list back.
    await signIn(second, newEmail('someone'));
    expect(await wishlist(second)).toEqual([]);
    await second.waitForLoadState('networkidle');
    await second.getByRole('button', { name: 'Sign out' }).click();
    await expect(second).toHaveURL(/:\d+\/$/);
    await signIn(second, email);
    expect(await wishlist(second)).toEqual(kept);
    await other.close();
  });

  test('checkout prefills the email and comes back after signing in', async ({ page }) => {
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
    await page.getByRole('link', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/account\/login\?next=%2Fcheckout$/);
    const email = newEmail();
    await toCodeStep(page, email);
    await page.keyboard.type(MASTER);
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByLabel('Email or mobile number')).toHaveValue(email);
    await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0);
  });
});
