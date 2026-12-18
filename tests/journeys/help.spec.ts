import { expect, test } from '@playwright/test';

/* Journey 5: footer -> FAQ search -> contact form, bridal topic -> sent. */
test('help: FAQ, then a bridal enquiry', async ({ page }) => {
  test.slow();
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const footer = page.getByRole('contentinfo').filter({ visible: true });
  // Mobile: the footer's columns are disclosures; Help is closed by default.
  const help = footer.locator('summary', { hasText: 'Help' });
  if (await help.isVisible()) await help.click();
  await footer.getByRole('link', { name: 'FAQ', exact: true }).click();
  await expect(page).toHaveURL(/\/pages\/faq$/);

  const search = page.getByRole('searchbox', { name: 'Search help topics' });
  await search.fill('silk');
  await expect(page.getByText(/\d+ questions? found/)).toBeAttached();

  await page.goto('/pages/contact');
  await page.waitForLoadState('networkidle');
  const form = page.getByRole('form', { name: 'Send us a message' });
  await form.getByLabel('Topic').selectOption('bridal');
  await form.getByLabel('Full name').fill('Ananya Rao');
  await form.getByRole('textbox', { name: 'Email' }).fill('ananya@example.com');
  await form
    .getByLabel('Message')
    .fill('We are planning a December wedding and would love a custom lehenga.');
  await form.getByLabel('Event date (optional)').fill('2099-01-31');
  await form.getByLabel('Budget range (optional)').selectOption('Not sure yet');
  // The form refuses submissions faster than a person could type (bot guard).
  await page.waitForTimeout(3_200);
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText(/^Thank you — we’ll reply/)).toBeVisible({ timeout: 15_000 });
});
