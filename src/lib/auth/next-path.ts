import { ROUTES } from '@/lib/constants';

const BASE = 'http://internal.invalid';

/**
 * Where to go after signing in: the `next` parameter when it is a path on this site, else
 * /account. Anything that could leave the site (absolute and protocol-relative URLs,
 * backslashes, control characters) or loop back to the sign-in page is refused.
 */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || /[\\\u0000-\u001f]/.test(raw)) return ROUTES.account;
  let url: URL;
  try {
    url = new URL(raw, BASE);
  } catch {
    return ROUTES.account;
  }
  // "//host" resolves to another origin; "/x/..//host" normalises to a "//host" path.
  if (url.origin !== BASE || url.pathname.startsWith('//')) return ROUTES.account;
  if (url.pathname === ROUTES.login || url.pathname.startsWith(`${ROUTES.login}/`)) {
    return ROUTES.account;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

/** The sign-in page, returning to `path` afterwards. */
export const loginHref = (path: string) => `${ROUTES.login}?next=${encodeURIComponent(path)}`;
