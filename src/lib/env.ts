import { z } from 'zod';

import { parseAreas } from './data/areas';
import { resolveSiteUrl, siteUrlProblem, type SiteUrlVars } from './site-url';

/** Treats unset or blank values as undefined so `.optional()` / `.default()` apply. */
const optionalString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().optional(),
);

const booleanFlag = z
  .preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.enum(['true', 'false', '1', '0']).optional(),
  )
  .transform((value) => value === undefined || value === 'true' || value === '1');

/** Vercel sets the VERCEL_* ones itself; they fill in for a missing NEXT_PUBLIC_SITE_URL. */
const siteUrlVars: SiteUrlVars = {
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  VERCEL: process.env.VERCEL,
  VERCEL_ENV: process.env.VERCEL_ENV,
  VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  VERCEL_URL: process.env.VERCEL_URL,
};

const envSchema = z
  .object({
    SHOPIFY_STORE_DOMAIN: optionalString,
    SHOPIFY_STOREFRONT_ACCESS_TOKEN: optionalString,
    SHOPIFY_API_VERSION: optionalString.transform((value) => value ?? '2025-10'),
    SHOPIFY_REVALIDATION_SECRET: optionalString,
    /** Signs the session cookie (32+ characters). Optional only while USE_MOCK_DATA=true. */
    SESSION_SECRET: optionalString,
    /** Already resolved (lib/site-url.ts). A deployment on localhost or http fails the build. */
    NEXT_PUBLIC_SITE_URL: z.url().superRefine((url, ctx) => {
      const message = siteUrlProblem(url, siteUrlVars);
      if (message) ctx.addIssue({ code: 'custom', message });
    }),
    /** Google Maps "Embed a map" URL for the contact page; a placeholder shows without it. */
    NEXT_PUBLIC_MAPS_EMBED_URL: optionalString.pipe(
      z.url({ protocol: /^https$/, error: 'Use an https:// URL.' }).optional(),
    ),
    NEXT_PUBLIC_INSTAGRAM_HANDLE: optionalString.transform((value) => value ?? '[instaid]'),
    /** Defaults to true, so a missing flag never breaks local development. */
    USE_MOCK_DATA: booleanFlag,
    /**
     * With USE_MOCK_DATA=false: the data areas served by Shopify (lib/data/areas.ts), e.g.
     * "catalog,search". Unset = all of them.
     */
    SHOPIFY_AREAS: optionalString.transform((value, ctx) => {
      try {
        return parseAreas(value);
      } catch (error) {
        ctx.addIssue({ code: 'custom', message: (error as Error).message });
        return z.NEVER;
      }
    }),
  })
  .superRefine((values, ctx) => {
    if (values.SESSION_SECRET && values.SESSION_SECRET.length < 32) {
      ctx.addIssue({
        code: 'custom',
        path: ['SESSION_SECRET'],
        message: 'Use at least 32 characters.',
      });
    }
    if (values.USE_MOCK_DATA) return;
    if (!values.SESSION_SECRET) {
      ctx.addIssue({
        code: 'custom',
        path: ['SESSION_SECRET'],
        message: 'Required when USE_MOCK_DATA is false.',
      });
    }
    if (!values.SHOPIFY_STORE_DOMAIN) {
      ctx.addIssue({
        code: 'custom',
        path: ['SHOPIFY_STORE_DOMAIN'],
        message: 'Required when USE_MOCK_DATA is false.',
      });
    }
    if (!values.SHOPIFY_STOREFRONT_ACCESS_TOKEN) {
      ctx.addIssue({
        code: 'custom',
        path: ['SHOPIFY_STOREFRONT_ACCESS_TOKEN'],
        message: 'Required when USE_MOCK_DATA is false.',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

/*
 * Each variable is referenced explicitly so Next.js can inline the NEXT_PUBLIC_* values
 * into client bundles. Non-public values are only defined on the server; in the browser
 * they read as undefined, and USE_MOCK_DATA falls back to true, so validation still passes.
 */
const parsed = envSchema.safeParse({
  SHOPIFY_STORE_DOMAIN: process.env.SHOPIFY_STORE_DOMAIN,
  SHOPIFY_STOREFRONT_ACCESS_TOKEN: process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN,
  SHOPIFY_API_VERSION: process.env.SHOPIFY_API_VERSION,
  SHOPIFY_REVALIDATION_SECRET: process.env.SHOPIFY_REVALIDATION_SECRET,
  SESSION_SECRET: process.env.SESSION_SECRET,
  NEXT_PUBLIC_SITE_URL: resolveSiteUrl(siteUrlVars),
  NEXT_PUBLIC_MAPS_EMBED_URL: process.env.NEXT_PUBLIC_MAPS_EMBED_URL,
  NEXT_PUBLIC_INSTAGRAM_HANDLE: process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE,
  USE_MOCK_DATA: process.env.USE_MOCK_DATA,
  SHOPIFY_AREAS: process.env.SHOPIFY_AREAS,
});

if (!parsed.success) {
  throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
}

export const env: Env = parsed.data;
