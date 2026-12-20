import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/* Product page frame, gallery and zoom at every breakpoint. */

const HANDLE = 'kurti-ivory-chanderi-01'; // colours: Ivory, Blush
const URL = `/products/${HANDLE}`;

const gallery = (page: Page) => page.getByRole('region', { name: 'Product images' });
const shots = (page: Page) => gallery(page).locator('ul > li');
const zoom = (page: Page) => page.getByRole('dialog', { name: 'Product images' });

async function open(page: Page, path = URL) {
  await page.goto(path);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
}

/** Distinct left offsets of the gallery images = visible column count. */
const columns = (page: Page) =>
  shots(page).evaluateAll(
    (items) => new Set(items.map((el) => Math.round(el.getBoundingClientRect().left))).size,
  );

test.describe('product page', () => {
  test('frame and metadata', async ({ page }) => {
    await open(page);
    await expect(page).toHaveTitle(/^Ivory Chanderi Kurti · Kaushal's$/);
    await expect(shots(page)).toHaveCount(5);
    await expect(
      gallery(page).getByRole('button', { name: 'Open Front image in zoom' }),
    ).toBeVisible();
    await expect(page.getByRole('region', { name: 'Product details' })).toBeVisible();
    // Recently viewed is recorded on mount.
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('kaushals:recently-viewed')))
      .toBe(JSON.stringify([HANDLE]));
  });

  test('gallery layout per breakpoint', async ({ page }, info) => {
    await open(page);
    const project = info.project.name;
    if (project === 'desktop') {
      expect(await columns(page)).toBe(2);
      // The odd last image spans both columns.
      const [firstBox, lastBox] = [
        await shots(page).first().boundingBox(),
        await shots(page).last().boundingBox(),
      ];
      expect(lastBox!.width).toBeGreaterThan(firstBox!.width * 1.9);
      await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText(
        'Home/Kurti/[Product name]',
      );
    } else if (project === 'tablet') {
      await page.setViewportSize({ width: 834, height: 1112 });
      expect(await columns(page)).toBe(1);
      expect(Math.round((await shots(page).first().boundingBox())!.width)).toBe(420);
    } else {
      // Own top bar, no site header, no tab bar.
      await expect(page.getByRole('link', { name: 'Back to Kurti' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Share' })).toBeVisible();
      await expect(page.getByRole('banner')).toBeHidden();
      await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toBeHidden();
      const viewport = page.viewportSize()!;
      expect(Math.round((await shots(page).first().boundingBox())!.width)).toBe(viewport.width);
      await expect(gallery(page).getByText('1 / 5')).toBeVisible();
      await shots(page)
        .first()
        .locator('..')
        .evaluate((el) => el.scrollTo({ left: el.clientWidth * 2, behavior: 'instant' }));
      await expect(gallery(page).getByText('3 / 5')).toBeVisible();
    }
  });

  test('?colour= selects the colour and its images', async ({ page }) => {
    await open(page, `${URL}?colour=blush&size=m`);
    await expect(shots(page).first().getByRole('button')).toHaveAccessibleName(
      'Open Front image in zoom',
    );
    const labels = await gallery(page)
      .locator('ul > li')
      .evaluateAll((items) => items.map((el) => el.textContent?.trim()));
    expect(labels.every((label) => label?.startsWith('Blush'))).toBe(true);
  });

  test('zoom: keyboard, mouse zoom, focus return', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'mouse + keyboard');
    await open(page);
    const back = gallery(page).getByRole('button', { name: 'Open Back image in zoom' });
    await back.click();
    await expect(zoom(page)).toBeVisible();
    await expect(zoom(page).getByText('2 / 5')).toBeVisible();

    await page.keyboard.press('ArrowRight');
    await expect(zoom(page).getByText('3 / 5')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(zoom(page).getByText('2 / 5')).toBeVisible();
    await zoom(page).getByRole('button', { name: 'Show image 4 of 5' }).click();
    await expect(zoom(page).getByText('4 / 5')).toBeVisible();

    // Click toggles 2x.
    const slide = zoom(page).locator('li[data-index="3"] .will-change-transform');
    await slide.click();
    await expect(slide).toHaveCSS('transform', /matrix\(2, 0, 0, 2/);
    await slide.click();
    await expect(slide).toHaveCSS('transform', /matrix\(1, 0, 0, 1|none/);

    await page.keyboard.press('Escape');
    await expect(zoom(page)).toBeHidden();
    await expect(back).toBeFocused();
  });

  test('zoom: swipe, double-tap and pinch on touch', async ({ page }, info) => {
    test.skip(info.project.name === 'desktop', 'touch only');
    await open(page);
    await gallery(page).getByRole('button', { name: 'Open Front image in zoom' }).click();
    await expect(zoom(page).getByText('1 / 5')).toBeVisible();

    // Swipe = the scroll-snap track moving one slide.
    const track = zoom(page).locator('ul').first().locator('..');
    await track.evaluate((el) => el.scrollTo({ left: el.clientWidth, behavior: 'instant' }));
    await expect(zoom(page).getByText('2 / 5')).toBeVisible();

    const slide = zoom(page).locator('li[data-index="1"] .will-change-transform');
    const box = (await slide.boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;

    // Double-tap toggles 2.5x.
    await page.touchscreen.tap(cx, cy);
    await page.touchscreen.tap(cx, cy);
    await expect(slide).toHaveCSS('transform', /matrix\(2\.5, 0, 0, 2\.5/);
    await page.touchscreen.tap(cx, cy);
    await page.touchscreen.tap(cx, cy);
    await expect(slide).toHaveCSS('transform', /matrix\(1, 0, 0, 1|none/);

    // Pinch out with two pointers.
    await slide.locator('..').evaluate(
      (el, { x, y }) => {
        const fire = (type: string, id: number, px: number) =>
          el.dispatchEvent(
            new PointerEvent(type, {
              pointerId: id,
              pointerType: 'touch',
              clientX: px,
              clientY: y,
              bubbles: true,
              isPrimary: id === 1,
            }),
          );
        fire('pointerdown', 1, x - 20);
        fire('pointerdown', 2, x + 20);
        fire('pointermove', 1, x - 50);
        fire('pointermove', 2, x + 50);
        fire('pointerup', 1, x - 50);
        fire('pointerup', 2, x + 50);
      },
      { x: cx, y: cy },
    );
    await expect(slide).toHaveCSS('transform', /matrix\(2\.5, 0, 0, 2\.5/);

    await zoom(page).getByRole('button', { name: 'Close zoom' }).click();
    await expect(zoom(page)).toBeHidden();
  });

  test('no layout shift while loading; no axe violations', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'once');
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[]) {
          if (!entry.hadRecentInput) (window as unknown as { __cls: number }).__cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await open(page);
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
    expect(cls).toBeLessThan(0.02);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });

  test('unknown handle is a 404 page', async ({ page }) => {
    await page.goto('/products/does-not-exist');
    await expect(page.getByText('This piece is no longer available')).toBeVisible();
  });
});
