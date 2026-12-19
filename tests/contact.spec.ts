import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* Contact page: quick links, the form (validation, bridal fields, sending), prefills. */

const form = (page: Page) => page.getByRole('form', { name: 'Send us a message' });

async function open(page: Page, query = '') {
  await page.goto(`/pages/contact${query}`);
  await page.waitForLoadState('networkidle');
  await expect(form(page)).toBeVisible();
}

const MESSAGE = 'Where is my order? It has been more than a week.';

async function fillBasics(page: Page) {
  await form(page).getByLabel('Full name').fill('Ananya Rao');
  await form(page).getByRole('textbox', { name: 'Email' }).fill('ananya@example.com');
  await form(page).getByLabel('Message').fill(MESSAGE);
}

test.describe('contact page', () => {
  test('quick links, layout per breakpoint and metadata', async ({ page }, info) => {
    await open(page);
    await expect(page).toHaveTitle(/^Contact us/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contact Us');

    const main = page.locator('main');
    const whatsapp = main.getByRole('link', { name: /^WhatsApp/ });
    await expect(whatsapp).toHaveAttribute('href', /^https:\/\/wa\.me\/\d{10,}\?text=Hello/);
    await expect(main.getByRole('link', { name: /^Call/ })).toHaveAttribute('href', /^tel:\+\d+$/);
    const email = main.getByRole('link', { name: /^Email/ });
    await expect(email).toHaveAttribute('href', /^mailto:/);
    await expect(main.getByRole('link', { name: 'Get directions' })).toHaveCount(1);

    const box = async (locator: ReturnType<Page['locator']>) => (await locator.boundingBox())!;
    const [first, second, formBox] = [await box(whatsapp), await box(email), await box(form(page))];
    if (info.project.name === 'desktop') {
      expect(second.y).toBeGreaterThan(first.y); // stacked, beside the form
      expect(formBox.x).toBeGreaterThan(first.x + first.width);
    } else {
      expect(second.y).toBe(first.y); // in a row, above the form
      expect(formBox.y).toBeGreaterThan(first.y + first.height);
      if (info.project.name === 'mobile') expect(Math.round(first.height)).toBe(84);
    }

    // The store, beside the breadcrumb trail's BreadcrumbList.
    const blocks = (await main.locator('script[type="application/ld+json"]').allTextContents()).map(
      (text) => JSON.parse(text) as Record<string, unknown>,
    );
    const data = blocks.find((b) => b['@type'] === 'ClothingStore')!;
    expect(data).toBeTruthy();
    expect(blocks.some((b) => b['@type'] === 'BreadcrumbList')).toBe(true);
    expect(JSON.stringify(data)).not.toContain('['); // no placeholders for search engines
  });

  test('an empty form explains each problem and focuses the first', async ({ page }) => {
    await open(page);
    await form(page).getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText('Enter your full name.')).toBeVisible();
    await expect(page.getByText('Enter your email address.')).toBeVisible();
    await expect(page.getByText('Write at least 20 characters, so we can help.')).toBeVisible();
    const name = form(page).getByLabel('Full name');
    await expect(name).toBeFocused();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await form(page).getByLabel('Message').fill('Hello');
    await expect(form(page).getByText('5 / 2000')).toBeVisible();
  });

  test('sending shows the thank-you panel; another message starts fresh', async ({ page }) => {
    await open(page, '?order=1234');
    await expect(form(page).getByLabel('Order number (optional)')).toHaveValue('1234');
    await fillBasics(page);
    await form(page).getByRole('button', { name: 'Send message' }).click();
    await expect(form(page).getByRole('button', { name: 'Sending…' })).toBeVisible();

    const panel = page.getByRole('status').filter({ hasText: 'Thank you — we’ll reply within' });
    await expect(panel).toBeVisible({ timeout: 15_000 });
    await expect(panel).toBeFocused();
    await expect(form(page)).toHaveCount(0);

    await page.getByRole('button', { name: 'Send another message' }).click();
    await expect(form(page).getByLabel('Message')).toHaveValue('');
    await expect(form(page).getByLabel('Full name')).toHaveValue('Ananya Rao');
    await expect(page.getByRole('heading', { name: 'Send us a message' })).toBeFocused();
  });

  test('a bridal enquiry reveals its own fields, and needs a phone to be called', async ({
    page,
  }) => {
    await open(page);
    const date = form(page).getByLabel('Event date (optional)');
    await expect(date).not.toBeVisible();
    await form(page).getByLabel('Topic').selectOption('bridal');
    await expect(date).toBeVisible();
    await expect(form(page).getByRole('radio', { name: 'Email' })).toBeChecked();

    await fillBasics(page);
    await date.fill('2020-01-01');
    await form(page).getByLabel('Budget range (optional)').selectOption('Not sure yet');
    await form(page).getByRole('radio', { name: 'Call' }).click();
    const send = form(page).getByRole('button', { name: 'Send message' });
    await send.click();
    await expect(page.getByText('Choose a date from today onwards.')).toBeVisible();
    await expect(page.getByText('Add a phone number so we can reach you that way.')).toBeVisible();

    await date.fill('2099-01-31');
    await form(page).getByLabel('Phone (optional)').fill('+91 98765 43210');
    await send.click();
    await expect(page.getByText(/^Thank you — we’ll reply/)).toBeVisible({ timeout: 15_000 });
  });

  test('links can choose the topic; nonsense in the link is ignored', async ({ page }) => {
    await open(page, '?topic=bridal');
    await expect(form(page).getByLabel('Topic')).toHaveValue('bridal');
    await expect(form(page).getByLabel('Event date (optional)')).toBeVisible();
    await open(page, '?topic=nope&order=%3Cscript%3E');
    await expect(form(page).getByLabel('Topic')).toHaveValue('order');
    await expect(form(page).getByLabel('Order number (optional)')).toHaveValue('');
  });

  test('signed in: name and email are filled in', async ({ page }) => {
    const email = `ananya.${Date.now().toString(36)}${process.pid}c@example.com`;
    await page.goto('/account/login?next=/pages/contact');
    await page.waitForLoadState('networkidle');
    await page.getByLabel('Email address').fill(email);
    await page.getByRole('button', { name: 'Send code' }).click();
    await expect(page.getByLabel('Digit 1 of 6')).toBeFocused();
    await page.keyboard.type('000000');
    await expect(page).toHaveURL(/\/pages\/contact$/);
    await expect(form(page).getByLabel('Full name')).toHaveValue('Ananya Sharma');
    await expect(form(page).getByRole('textbox', { name: 'Email' })).toHaveValue(email);
  });

  test('works by keyboard alone; no axe violations; no sideways scroll', async ({ page }) => {
    await open(page, '?topic=bridal');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    // Tab from the first field reaches Send without meeting the hidden honeypot.
    await form(page).getByLabel('Full name').focus();
    const send = form(page).getByRole('button', { name: 'Send message' });
    for (let i = 0; i < 16; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement?.id)).not.toBe('contact-extra');
      if (await send.evaluate((el) => el === document.activeElement)) break;
    }
    await expect(send).toBeFocused();
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
});
