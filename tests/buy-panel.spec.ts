import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* Buy panel, size guide and Notify me at every breakpoint. */

const HANDLE = 'kurti-ivory-chanderi-01'; // Ivory, Blush · XS sold out · ₹3,495
const URL = `/products/${HANDLE}`;

const panel = (page: Page) => page.getByRole('region', { name: 'Product details' });
const addButton = (page: Page) => panel(page).getByRole('button', { name: /^(Add to bag|Added)$/ });
const sizeGroup = (page: Page) => panel(page).getByRole('radiogroup', { name: /size/i });
const colourGroup = (page: Page) => panel(page).getByRole('radiogroup', { name: /Colour/ });

async function open(page: Page, path = URL) {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
}

test.describe('buy panel', () => {
  test('colour and size update the URL, images, header and price', async ({ page }, info) => {
    await open(page);
    await expect(panel(page).getByText('₹ 3,495')).toBeVisible();
    await expect(panel(page).getByText('Inclusive of all taxes')).toBeVisible();

    await colourGroup(page).getByRole('radio', { name: 'Blush' }).click();
    await expect(page).toHaveURL(/\?colour=blush$/);
    await expect(colourGroup(page).getByRole('radio', { name: 'Blush' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(
      page.getByRole('region', { name: 'Product images' }).locator('ul > li').first(),
    ).toContainText('Blush · Front');

    // Arrow keys move the colour selection.
    await colourGroup(page).getByRole('radio', { name: 'Blush' }).press('ArrowLeft');
    await expect(page).toHaveURL(/\?colour=ivory$/);
    await expect(colourGroup(page).getByRole('radio', { name: 'Ivory' })).toBeFocused();

    await sizeGroup(page).getByRole('radio', { name: 'M', exact: true }).click();
    await expect(page).toHaveURL(/\?colour=ivory&size=m$/);
    if (info.project.name !== 'mobile') {
      await expect(panel(page).getByText(/^Size:\s*M$/)).toBeVisible();
    }
  });

  test('sale price shows MRP and discount', async ({ page }) => {
    await open(page, '/products/kurti-green-linen-04');
    await expect(panel(page).getByText('₹ 3,295')).toBeVisible();
    await expect(panel(page).getByText('MRP ₹ 3,995')).toBeVisible();
    await expect(panel(page).getByText('(18% OFF)')).toBeVisible();
  });

  test('no size: Add to bag asks for one', async ({ page }) => {
    await open(page);
    await addButton(page).click();
    await expect(panel(page).getByText('Please select a size')).toBeVisible();
    await expect(sizeGroup(page)).toHaveAttribute('aria-invalid', 'true');
    await sizeGroup(page).getByRole('radio', { name: 'L', exact: true }).click();
    await expect(panel(page).getByText('Please select a size')).toHaveCount(0);
  });

  test('Add to bag: drawer on md+, toast on mobile', async ({ page }, info) => {
    await open(page, `${URL}?size=m`);
    await addButton(page).click();
    await expect(addButton(page)).toHaveText(/Added/);
    if (info.project.name === 'mobile') {
      const toast = page.getByText('Added to bag');
      await expect(toast).toBeVisible();
      await expect(page.getByText('[Product name] · Ivory · M')).toBeVisible();
      await expect(page.getByRole('button', { name: 'View bag' })).toBeVisible();
    } else {
      const drawer = page.getByRole('dialog', { name: /Your Bag/ });
      await expect(drawer).toBeVisible();
      await expect(drawer).toContainText('Ivory · M');
    }
    await expect(addButton(page)).toHaveText(/^Add to bag$/i, { timeout: 4000 });
  });

  test('sold-out size opens Notify me', async ({ page }, info) => {
    await open(page);
    const xs = sizeGroup(page).getByRole('radio', { name: 'XS, sold out' });
    await expect(xs).toHaveCSS('text-decoration-line', 'line-through');
    await xs.click();
    // Not selected (on mobile the open sheet makes the page behind it inert).
    if (info.project.name !== 'mobile') await expect(xs).toHaveAttribute('aria-checked', 'false');
    await expect(page).toHaveURL(/\/products\/kurti-ivory-chanderi-01$/);

    const scope =
      info.project.name === 'mobile'
        ? page.getByRole('dialog', { name: 'Notify me' })
        : panel(page);
    await expect(scope.getByText('XS is sold out. We’ll email you when it’s back.')).toBeVisible();
    if (info.project.name !== 'mobile') await expect(addButton(page)).toHaveCount(0);

    const email = scope.getByLabel('Email for restock alert');
    await email.fill('not-an-email');
    await scope.getByRole('button', { name: 'Notify me' }).click();
    await expect(scope.getByRole('alert')).toBeVisible();
    await email.fill('ananya@example.com');
    await scope.getByRole('button', { name: 'Notify me' }).click();
    await expect(scope.getByText('We’ll let you know.')).toBeVisible();

    if (info.project.name !== 'mobile') {
      // Choosing an available size brings Add to bag back.
      await sizeGroup(page).getByRole('radio', { name: 'S', exact: true }).click();
      await expect(addButton(page)).toBeVisible();
    }
  });

  test('size guide: dialog on md+, sheet on mobile, units convert', async ({ page }, info) => {
    await open(page);
    await panel(page).getByRole('button', { name: 'Size guide' }).click();
    const guide = page.getByRole('dialog', { name: 'Size Guide' });
    await expect(guide).toBeVisible();
    const viewport = page.viewportSize()!;
    if (info.project.name === 'mobile') {
      // Bottom sheet: flush with the bottom once the slide-in has finished.
      await expect
        .poll(async () => {
          const b = (await guide.boundingBox())!;
          return Math.round(b.y + b.height);
        })
        .toBe(viewport.height);
    } else {
      const box = (await guide.boundingBox())!;
      expect(box.width).toBeLessThanOrEqual(info.project.name === 'desktop' ? 760 : 640);
    }

    const xsBust = guide.getByRole('row', { name: /^XS/ }).getByRole('cell').first();
    await expect(xsBust).toHaveText('32');
    await guide.getByRole('button', { name: 'Cm' }).click();
    await expect(guide.getByRole('button', { name: 'Cm' })).toHaveAttribute('aria-pressed', 'true');
    await expect(xsBust).toHaveText('81.3');

    if (info.project.name === 'mobile') await guide.getByRole('button', { name: 'Got it' }).click();
    else await page.keyboard.press('Escape');
    await expect(guide).toBeHidden();
  });

  test('delivery check validates a 6-digit PIN', async ({ page }) => {
    await open(page);
    const pin = panel(page).getByLabel(/Check delivery/);
    await pin.fill('12a4');
    await expect(pin).toHaveValue('124');
    await panel(page).getByRole('button', { name: 'Check' }).click();
    await expect(panel(page).getByText('Enter a 6-digit PIN code.')).toBeVisible();
    await pin.fill('110001');
    await panel(page).getByRole('button', { name: 'Check' }).click();
    await expect(panel(page).getByText('Delivery by [DD Mon] · COD available')).toBeVisible();
  });

  test('mobile sticky buy bar', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'mobile only');
    await open(page);
    const bar = page.getByRole('button', { name: 'Select size' });
    // The panel's own button starts below the fold, so the bar is showing.
    await expect(bar).toBeVisible();
    await expect(bar).toBeInViewport();
    await bar.click();
    await expect(panel(page).getByText('Please select a size')).toBeVisible();
    await expect(sizeGroup(page)).toBeInViewport();

    await sizeGroup(page).getByRole('radio', { name: 'M', exact: true }).click();
    // With the panel's own button in view, the bar steps aside (aria-hidden, inert).
    await addButton(page).scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: 'Add to bag · M' })).toBeHidden();
  });

  test('no axe violations', async ({ page }) => {
    await open(page, `${URL}?size=m`);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
});
