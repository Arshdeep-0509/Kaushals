import { afterEach, describe, expect, it, vi } from 'vitest';

import { resolveSiteUrl, siteUrlProblem } from './site-url';

const production = {
  VERCEL: '1',
  VERCEL_ENV: 'production',
  VERCEL_PROJECT_PRODUCTION_URL: 'kaushals.example',
  VERCEL_URL: 'kaushals-abc123.vercel.app',
};
const preview = { ...production, VERCEL_ENV: 'preview' };

describe('resolveSiteUrl', () => {
  it('prefers NEXT_PUBLIC_SITE_URL', () => {
    const NEXT_PUBLIC_SITE_URL = 'https://www.kaushals.example';
    expect(resolveSiteUrl({ ...production, NEXT_PUBLIC_SITE_URL })).toBe(NEXT_PUBLIC_SITE_URL);
  });

  it('falls back to the Vercel domain for the environment, then localhost', () => {
    expect(resolveSiteUrl({ ...production, NEXT_PUBLIC_SITE_URL: ' ' })).toBe(
      'https://kaushals.example',
    );
    expect(resolveSiteUrl(preview)).toBe('https://kaushals-abc123.vercel.app');
    expect(resolveSiteUrl({})).toBe('http://localhost:3000');
  });
});

describe('siteUrlProblem', () => {
  it.each(['http://localhost:3000', 'https://localhost:3000', 'http://kaushals.example'])(
    'rejects %s on Vercel',
    (url) => {
      expect(siteUrlProblem(url, production)).toMatch(/https/);
      expect(siteUrlProblem(url, preview)).toMatch(/https/);
    },
  );

  it('accepts https on Vercel, and localhost anywhere else', () => {
    expect(siteUrlProblem('https://kaushals.example', production)).toBeNull();
    expect(siteUrlProblem('http://localhost:3000', {})).toBeNull();
    expect(siteUrlProblem('http://localhost:3000', { ...preview, VERCEL_ENV: 'development' })).toBe(
      null,
    );
  });
});

describe('env', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('stops a Vercel production build that still points at localhost', async () => {
    for (const [key, value] of Object.entries(production)) vi.stubEnv(key, value);
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'http://localhost:3000');
    vi.resetModules();
    await expect(import('./env')).rejects.toThrow(/NEXT_PUBLIC_SITE_URL/);
  });

  it('uses the production domain when the variable is unset', async () => {
    for (const [key, value] of Object.entries(production)) vi.stubEnv(key, value);
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.resetModules();
    const { env } = await import('./env');
    expect(env.NEXT_PUBLIC_SITE_URL).toBe('https://kaushals.example');
  });
});
