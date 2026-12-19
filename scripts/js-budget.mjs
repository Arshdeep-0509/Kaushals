/**
 * First-load JavaScript per route (compressed bytes over the wire), against a running
 * production server. Budget: 170 KB gzip per route.
 *   node scripts/js-budget.mjs http://localhost:3100 / /shop/kurti /products/kurti-ivory-chanderi-01
 * Counts every script requested until the network is idle, without any interaction (so
 * overlays, zoom, size guide, sonner and the consent dialog, which load on first use, are
 * not counted). Git Bash: prefix with MSYS_NO_PATHCONV=1 so "/" stays a path.
 */
import { chromium, devices } from '@playwright/test';

const BUDGET_KB = 170;
const [base = 'http://localhost:3100', ...paths] = process.argv.slice(2);
const routes = paths.length
  ? paths
  : [
      '/',
      '/shop/kurti',
      '/products/kurti-ivory-chanderi-01',
      '/search?q=silk',
      '/cart',
      '/wishlist',
      '/pages/faq',
      '/pages/contact',
      '/account/login',
    ];

const browser = await chromium.launch();
const rows = [];
for (const route of routes) {
  const context = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await context.newPage();
  const scripts = new Map();
  page.on('requestfinished', async (request) => {
    if (request.resourceType() !== 'script') return;
    const sizes = await request.sizes().catch(() => null);
    if (sizes) scripts.set(request.url(), sizes.responseBodySize + sizes.responseHeadersSize);
  });
  await page.goto(`${base}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const bytes = [...scripts.values()].reduce((sum, n) => sum + n, 0);
  rows.push({
    route,
    scripts: scripts.size,
    'JS KB (compressed)': Math.round(bytes / 1024),
    budget: bytes / 1024 <= BUDGET_KB ? 'ok' : `over ${BUDGET_KB}`,
  });
  await context.close();
}
await browser.close();
console.table(rows);
if (rows.some((r) => r.budget !== 'ok')) process.exitCode = 1;
