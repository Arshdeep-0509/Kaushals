'use client';

import * as React from 'react';

import { Button } from '@/components/ui/button';

import { accountCard } from './account-parts';
import Link from 'next/link';
import { ROUTES } from '@/lib/constants';

/** Error boundary body for the account pages: what happened, and a retry. */
export function AccountError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  React.useEffect(() => {
    if (process.env.NODE_ENV === 'development') console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className={`${accountCard} flex flex-col items-center gap-4 px-6 py-12 text-center`}
    >
      <h2 className="font-display text-[22px] text-brown">
        Something went wrong loading your account
      </h2>
      <p className="text-sm text-brown-soft">
        Your orders and details are safe. Please try again in a moment.
      </p>
      <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:gap-3">
        <Button onClick={() => retry()} className="h-[50px] px-8">
          Try again
        </Button>
        <Button asChild variant="outline" className="h-[50px] px-8">
          <Link href={ROUTES.contact}>Contact us</Link>
        </Button>
      </div>
    </div>
  );
}
