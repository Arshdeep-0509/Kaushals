import { defineConfig, devices } from '@playwright/test';

/*
 * E2E tests against a production build. `pnpm test:e2e` builds and starts the app on
 * PORT (default 3200, so it never clashes with `pnpm dev` on 3000) unless one is running.
 * All projects use Chromium (install once: `pnpm exec playwright install chromium`);
 * set PW_CHANNEL=msedge or chrome to use an installed browser instead.
 */
const PORT = Number(process.env.PORT ?? 3200);
const baseURL = `http://localhost:${PORT}`;

/*
 * Every test starts with a stored cookie choice, so the consent banner (shown 1s after a
 * first visit) never covers what a test is clicking. tests/system.spec.ts clears it to
 * test the banner itself.
 */
const consentChosen = {
  cookies: [
    {
      name: 'kaushals_consent',
      value: encodeURIComponent(
        JSON.stringify({
          v: 1,
          necessary: true,
          analytics: false,
          marketing: false,
          at: '2026-01-01T00:00:00.000Z',
        }),
      ),
      domain: 'localhost',
      path: '/',
      expires: -1,
      httpOnly: false,
      secure: false,
      sameSite: 'Lax' as const,
    },
  ],
  origins: [],
};

export default defineConfig({
  testDir: 'tests',
  timeout: 45_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'off',
    storageState: consentChosen,
    ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  },
  projects: [
    { name: 'mobile', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    { name: 'tablet', use: { ...devices['iPad Mini'], browserName: 'chromium' } },
    {
      name: 'desktop',
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: `pnpm build && pnpm start -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
