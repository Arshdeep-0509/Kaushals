/**
 * Lighthouse (mobile + desktop) for a running production server.
 *   node scripts/lighthouse.mjs http://localhost:3100 / /styleguide
 *   node scripts/lighthouse.mjs --devtools http://localhost:3100 /   (applied throttling instead of simulated)
 *   node scripts/lighthouse.mjs --cpu=1.7 http://localhost:3100 /     (mobile CPU slowdown; default 4)
 * The 4x default assumes a fast host (benchmark index around 2,000+). On a slower host,
 * calibrate so host BI / multiplier stays about the same (~550 for the mobile preset):
 * each report records environment.benchmarkIndex.
 * Uses Playwright's Chromium. Reports go to qa/lighthouse/ (git-ignored).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

import { chromium } from '@playwright/test';

const argv = process.argv.slice(2);
const devtools = argv.includes('--devtools');
const cpu = argv.find((a) => a.startsWith('--cpu='))?.slice('--cpu='.length);
const [base = 'http://localhost:3100', ...paths] = argv.filter((a) => !a.startsWith('--'));
const targets = paths.length ? paths : ['/'];
mkdirSync('qa/lighthouse', { recursive: true });

const chrome = chromium.executablePath();
const rows = [];

for (const path of targets) {
  for (const preset of ['mobile', 'desktop']) {
    const slug = `${path === '/' ? 'home' : path.replace(/\W+/g, '-').replace(/^-|-$/g, '')}-${preset}`;
    const out = `qa/lighthouse/${slug}.json`;
    const args = [
      'dlx',
      'lighthouse@12',
      `${base}${path}`,
      '--output=json',
      `--output-path=${out}`,
      '--quiet',
      '--chrome-flags="--headless=new --no-sandbox"',
      ...(preset === 'desktop' ? ['--preset=desktop'] : []),
      ...(devtools ? ['--throttling-method=devtools'] : []),
      ...(cpu && preset === 'mobile' ? [`--throttling.cpuSlowdownMultiplier=${cpu}`] : []),
    ];
    execFileSync('pnpm', args, {
      env: { ...process.env, CHROME_PATH: chrome },
      stdio: 'ignore',
      shell: true,
    });
    const r = JSON.parse(readFileSync(out, 'utf8'));
    const score = (k) => Math.round((r.categories[k]?.score ?? 0) * 100);
    const a = r.audits;
    rows.push({
      page: path,
      preset: devtools ? `${preset} (devtools throttling)` : preset,
      performance: score('performance'),
      accessibility: score('accessibility'),
      bestPractices: score('best-practices'),
      seo: score('seo'),
      LCP: a['largest-contentful-paint'].displayValue,
      CLS: a['cumulative-layout-shift'].displayValue,
      TBT: a['total-blocking-time'].displayValue,
      failing: Object.values(r.categories)
        .flatMap((c) => c.auditRefs.map((ref) => a[ref.id]))
        .filter(
          (x) =>
            x.score !== null &&
            x.score < 0.9 &&
            x.scoreDisplayMode !== 'notApplicable' &&
            x.scoreDisplayMode !== 'informative' &&
            x.scoreDisplayMode !== 'manual',
        )
        .map((x) => `${x.id}${x.displayValue ? ` (${x.displayValue})` : ''}`)
        .slice(0, 12),
    });
  }
}
console.log(JSON.stringify(rows, null, 1));
