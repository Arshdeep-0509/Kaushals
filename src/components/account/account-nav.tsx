'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useSignOut } from '@/components/auth/use-sign-out';
import { ACCOUNT_NAV, ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Breadcrumbs } from '@/components/common/breadcrumbs';

/** "Sign out" as a row, tab or link: the styling comes from where it sits. */
export function SignOutLink({ className }: { className?: string }) {
  const { signOut, pending } = useSignOut();
  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      aria-busy={pending || undefined}
      className={cn('cursor-pointer text-sale disabled:opacity-60', className)}
    >
      {pending ? 'Signing out…' : 'Sign out'}
    </button>
  );
}

/** Overview matches only itself; the others also cover their sub-pages. */
const isCurrent = (href: string, pathname: string | null) =>
  pathname !== null &&
  (href === ROUTES.account
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`));

const item =
  'flex min-h-13 items-center text-13 tracking-[0.16em] whitespace-nowrap uppercase lg:border-b lg:border-gold-soft lg:text-sm lg:tracking-[0.14em]';

/**
 * Account sections: tabs with a gold underline on tablet, a sidebar with a gold left border
 * on desktop. Not on mobile, where the overview's tiles and back links take over.
 */
export function AccountNav({ pathname = null }: { pathname?: string | null }) {
  return (
    <nav
      aria-label="Account"
      className="hidden border-gold-soft md:flex md:overflow-x-auto md:border-b lg:max-w-[260px] lg:flex-[1_1_220px] lg:flex-col lg:self-start lg:border-t lg:border-b-0"
    >
      {ACCOUNT_NAV.map(({ label, href }) => {
        const current = isCurrent(href, pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={cn(
              item,
              'text-brown transition-colors duration-(--duration-fast) ease-luxe hover:text-ink',
              'md:border-b-2 md:px-4 lg:border-l-2 lg:pr-4 lg:pl-3.5',
              current
                ? 'font-medium md:border-b-gold lg:border-b lg:border-b-gold-soft lg:border-l-gold'
                : 'md:border-b-transparent lg:border-b lg:border-b-gold-soft lg:border-l-transparent',
            )}
          >
            {label}
          </Link>
        );
      })}
      <SignOutLink
        className={cn(
          item,
          'md:ml-auto md:border-b-2 md:border-b-transparent md:px-2 lg:ml-0 lg:border-b lg:border-b-gold-soft lg:pl-4',
        )}
      />
    </nav>
  );
}

/** Reads the pathname, so render it inside <Suspense> with <AccountNav /> as the fallback. */
export function RoutedAccountNav() {
  return <AccountNav pathname={usePathname()} />;
}

/** "Home / My account / Orders" for the account sections (no structured data: noindex). */
export function AccountBreadcrumbs({ className }: { className?: string }) {
  const pathname = usePathname();
  const section = ACCOUNT_NAV.find(
    ({ href }) => href !== ROUTES.account && isCurrent(href, pathname),
  );
  return (
    <Breadcrumbs
      items={[
        { label: 'Home', href: ROUTES.home },
        { label: 'My account', href: ROUTES.account },
        ...(section ? [section] : []),
      ]}
      className={className}
    />
  );
}
