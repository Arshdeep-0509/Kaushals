/*
 * The site's own address, for canonicals, share images, the sitemap and structured data.
 * Link previews (WhatsApp, Facebook) need it to be absolute and https.
 */

const LOCAL_URL = 'http://localhost:3000';

export type SiteUrlVars = Partial<
  Record<
    | 'NEXT_PUBLIC_SITE_URL'
    | 'VERCEL'
    | 'VERCEL_ENV'
    | 'VERCEL_PROJECT_PRODUCTION_URL'
    | 'VERCEL_URL',
    string
  >
>;

const clean = (value?: string) => value?.trim() || undefined;

/**
 * NEXT_PUBLIC_SITE_URL when set. Otherwise, on Vercel: the project's production domain
 * (production) or the deployment's own URL (preview). Otherwise localhost.
 */
export function resolveSiteUrl(vars: SiteUrlVars): string {
  const explicit = clean(vars.NEXT_PUBLIC_SITE_URL);
  if (explicit) return explicit;
  // Vercel gives hosts without a protocol.
  const host =
    (vars.VERCEL_ENV === 'production' && clean(vars.VERCEL_PROJECT_PRODUCTION_URL)) ||
    clean(vars.VERCEL_URL);
  return host ? `https://${host}` : LOCAL_URL;
}

/**
 * Why a deployed site must not use this URL, or null. Only checked on Vercel deployments:
 * `pnpm build && pnpm start` on a computer is meant to run on http://localhost.
 */
export function siteUrlProblem(url: string, vars: SiteUrlVars): string | null {
  const deployed = !!clean(vars.VERCEL) && vars.VERCEL_ENV !== 'development';
  if (!deployed || !URL.canParse(url)) return null;
  const { protocol, hostname } = new URL(url);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  if (protocol === 'https:' && !local) return null;
  return `A deployed site needs a public https:// URL, not ${url}. Set it to the domain, or remove it to use Vercel's.`;
}
