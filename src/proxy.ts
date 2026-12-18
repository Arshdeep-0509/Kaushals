import { NextResponse, type NextRequest } from 'next/server';

import { loginHref, safeNextPath } from '@/lib/auth/next-path';
import { SESSION_COOKIE, verifySession } from '@/lib/auth/session';
import { ROUTES } from '@/lib/constants';
import { LISTING_NOINDEX_HEADER, noindexListing } from '@/lib/listing/robots';

/**
 * This Next version's name for middleware.ts.
 *
 * Listings (/shop…): two or more filter groups -> X-Robots-Tag noindex (lib/listing/robots.ts).
 *
 * Account pages:
 * - Signed out: /account and everything under it go to /account/login?next=<path>.
 * - Signed in: /account/login goes to `next`, else /account.
 *
 * Only page loads are redirected. Server actions post to the page they are on and must
 * check getSession() themselves.
 */
export async function proxy(request: NextRequest) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return NextResponse.next();

  const { pathname, search, searchParams } = request.nextUrl;

  if (pathname === ROUTES.shop || pathname.startsWith(`${ROUTES.shop}/`)) {
    const response = NextResponse.next();
    if (noindexListing(searchParams)) response.headers.set('X-Robots-Tag', LISTING_NOINDEX_HEADER);
    return response;
  }

  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === ROUTES.login) {
    if (!session) return NextResponse.next();
    return NextResponse.redirect(new URL(safeNextPath(searchParams.get('next')), request.url));
  }
  if (session) return NextResponse.next();
  return NextResponse.redirect(new URL(loginHref(`${pathname}${search}`), request.url));
}

export const config = { matcher: ['/account', '/account/:path*', '/shop', '/shop/:path*'] };
