import { expect, test, type Page } from '@playwright/test';

/* The /cart page at every breakpoint. */

const panel = (page: Page) => page.getByRole('region', { name: 'Product details' });
const items = (page: Page) => page.getByRole('region', { name: 'Bag items' });
/** Summary (md+) or price details + bottom bar (mobile): wherever totals are visible. */
const totals = (page: Page, mobile: boolean) =>
  mobile
    ? page.getByRole('region', { name: /Price details/ })
    : page.getByRole('complementary', { name: 'Order Summary' });

async function addToBag(page: Page, handle: string, size: string) {
  await page.goto(`/products/${handle}?size=${size}`);
  await page.waitForLoadState('networkidle');
  const add = panel(page).getByRole('button', { name: /^Add to bag$/i });
  await add.scrollIntoViewIfNeeded();
  await add.click();
  await expect(page.getByRole('link', { name: /^Bag, [1-9]/ }).first()).toBeAttached();
  await page.waitForTimeout(300);
}

async function openBag(page: Page) {
  await page.goto('/cart');
  await page.waitForLoadState('networkidle');
}

test.describe('cart page', () => {
  test('add from product, change quantity, apply WELCOME10: totals add up', async ({
    page,
  }, info) => {
    const mobile = info.project.name === 'mobile';
    await addToBag(page, 'kurti-white-cotton-07', 'm'); // ₹1,495
    await openBag(page);
    await expect(items(page).getByRole('article')).toHaveCount(1);

    await items(page).getByRole('button', { name: 'Increase quantity' }).click();
    await expect(totals(page, mobile).getByText('₹ 2,990').first()).toBeVisible();

    if (mobile) await page.getByRole('button', { name: 'Apply discount code' }).click();
    const scope = mobile ? items(page) : totals(page, mobile);
    await scope.getByRole('textbox', { name: 'Discount code' }).fill('welcome10');
    await scope.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(scope.getByRole('list', { name: 'Applied codes' })).toContainText('WELCOME10');
    // 10% of ₹2,990 = ₹299 off.
    await expect(totals(page, mobile).getByText('− ₹ 299')).toBeVisible();
    await expect(totals(page, mobile).getByText('₹ 2,691')).toBeVisible();

    // Invalid and not-yet-applicable codes explain themselves.
    await scope.getByRole('textbox', { name: 'Discount code' }).fill('NOPE');
    await scope.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(scope.getByRole('alert')).toContainText('not a valid code');
    await scope.getByRole('textbox', { name: 'Discount code' }).fill('FESTIVE500');
    await scope.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(scope.getByRole('alert')).toContainText('does not apply');

    // Codes persist across a reload, and can be removed.
    await page.reload();
    await page.waitForLoadState('networkidle');
    if (mobile)
      await expect(page.getByRole('button', { name: 'Apply discount code' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    await expect(totals(page, mobile).getByText('₹ 2,691')).toBeVisible();
    await scope.getByRole('button', { name: 'Remove code WELCOME10' }).click();
    await expect(totals(page, mobile).getByText('− ₹ 299')).toHaveCount(0);
  });

  test('change size, save a note, remove with undo', async ({ page }, info) => {
    const mobile = info.project.name === 'mobile';
    await addToBag(page, 'kurti-white-cotton-07', 'm');
    await openBag(page);
    const line = items(page).getByRole('article').first();

    await line
      .getByRole('button', { name: 'Size: M. Change size' })
      .filter({ visible: true })
      .click();
    const picker = mobile
      ? page.getByRole('dialog', { name: 'Select size' })
      : page.getByRole('dialog', { name: /Sizes for/ });
    await picker.getByRole('button', { name: 'L', exact: true }).click();
    await expect(
      line.getByRole('button', { name: 'Size: L. Change size' }).filter({ visible: true }),
    ).toBeVisible();
    // Still one piece: the size was swapped, not added.
    await expect(
      mobile
        ? page.getByRole('heading', { level: 1, name: /Your Bag \(1\)/ })
        : page.getByRole('link', { name: /^Bag, 1 piece/ }).first(),
    ).toBeAttached();

    const note = page
      .getByPlaceholder('Gift message or delivery instructions')
      .filter({ visible: true });
    await note.fill('Please gift wrap');
    await expect(page.getByText('Saved').filter({ visible: true })).toBeVisible();
    await page.reload();
    await expect(
      page.getByPlaceholder('Gift message or delivery instructions').filter({ visible: true }),
    ).toHaveValue('Please gift wrap');

    const remove = mobile
      ? items(page)
          .getByRole('button', { name: /^Remove \[Product name\]/ })
          .filter({ visible: true })
      : items(page)
          .getByRole('button', { name: /^Remove/ })
          .filter({ visible: true });
    await remove.first().click();
    await expect(page.getByText('Your bag is empty')).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(items(page).getByRole('article')).toHaveCount(1);
  });

  test('a line that sold out blocks checkout', async ({ page, context, baseURL }, info) => {
    // XS of this kurti is sold out in the mock catalogue.
    const stored = {
      id: 'mock-test',
      lines: [
        {
          variantId: 'gid://shopify/ProductVariant/mock-kurti-ivory-chanderi-01-IVO-XS',
          quantity: 1,
        },
      ],
      codes: [],
      note: '',
    };
    await context.addCookies([
      { name: 'kaushals_cart', value: encodeURIComponent(JSON.stringify(stored)), url: baseURL! },
      { name: 'kaushals_cart_count', value: '1', url: baseURL! },
    ]);
    await openBag(page);
    await expect(items(page).getByText('Sold out — remove to continue')).toBeVisible();
    const checkout = page.getByRole('button', {
      name: info.project.name === 'mobile' ? 'Checkout' : 'Proceed to checkout',
    });
    await expect(checkout).toBeDisabled();
    await expect(
      page.getByText('Remove the sold-out pieces to continue.').filter({ visible: true }),
    ).toBeVisible();
  });

  test('empty bag: start shopping, bestsellers, tab bar on mobile', async ({ page }, info) => {
    await openBag(page);
    await expect(page.getByText('Your bag is empty')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Start shopping' })).toHaveAttribute(
      'href',
      '/shop',
    );
    await expect(page.getByRole('list', { name: 'Bestsellers' }).getByRole('article')).toHaveCount(
      4,
    );
    const tabBar = page.getByRole('navigation', { name: 'Main' });
    if (info.project.name === 'mobile') {
      await expect(tabBar).toBeVisible();
      await expect(page.getByRole('banner')).toBeHidden(); // own top bar instead
    } else {
      await expect(tabBar).toBeHidden();
    }
  });

  test('mobile: own top bar, no tab bar, sticky checkout bar', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'mobile only');
    await addToBag(page, 'kurti-green-linen-04', 's'); // ₹3,295, MRP ₹3,995
    await openBag(page);
    await expect(page.getByRole('heading', { level: 1, name: /Your Bag/ })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    const checkout = page.getByRole('button', { name: 'Checkout', exact: true });
    await expect(checkout).toBeInViewport();
    await expect(page.getByText('Saving ₹ 700')).toBeVisible();
  });
});
