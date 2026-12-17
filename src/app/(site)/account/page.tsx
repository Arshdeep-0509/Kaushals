import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { ChevronRight, Heart } from 'lucide-react';

import { SignOutButton } from '@/components/auth/sign-out-button';
import { Skeleton } from '@/components/ui/skeleton';
import { getSession } from '@/lib/auth/server';
import { ROUTES } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'My account',
  robots: { index: false, follow: true },
};

/**
 * Signed-out visitors never reach this (src/proxy.ts); the check is a second lock. It shows
 * nothing rather than redirecting, because signing out re-renders this page on its way home.
 */
async function Greeting() {
  const session = await getSession();
  if (!session) return null;
  return (
    <>
      <h1 className="text-h1">
        Hello, <em className="italic">{session.firstName}</em>
      </h1>
      <p className="mt-2 text-sm break-words text-brown-soft">{session.email}</p>
    </>
  );
}

/** Stub: Prompt 25 builds the dashboard. Greeting, Wishlist tile and Sign out work already. */
export default function AccountPage() {
  return (
    <div className="container-site section-y">
      <Suspense fallback={<Skeleton className="h-[72px] w-60" />}>
        <Greeting />
      </Suspense>
      <ul className="mt-8 grid max-w-[720px] gap-4 sm:grid-cols-2">
        <li>
          <Link
            href={`${ROUTES.wishlist}?from=account`}
            className="flex min-h-20 items-center gap-4 border border-line bg-white px-5 py-4 text-brown transition-colors duration-(--duration-fast) ease-luxe hover:border-brown"
          >
            <Heart className="size-5 text-gold-deep" strokeWidth={1.4} aria-hidden />
            <span className="flex flex-1 flex-col">
              <span className="font-display text-lg">Wishlist</span>
              <span className="text-sm text-brown-soft">Pieces you have saved</span>
            </span>
            <ChevronRight className="size-5" strokeWidth={1.4} aria-hidden />
          </Link>
        </li>
      </ul>
      <SignOutButton className="mt-8" />
    </div>
  );
}
