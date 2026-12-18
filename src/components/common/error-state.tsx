'use client';

import * as React from 'react';
import Link from 'next/link';

import { Ornament } from '@/components/common/ornament';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Body of every error boundary: Ornament, a Playfair heading, one line of reassurance,
 * "Try again" (the boundary's retry) and a way out. Errors are logged in development
 * only; production shows the digest so support can find the server log.
 */
export function ErrorState({
  error,
  retry,
  title = 'Something went wrong',
  message = 'It’s not you — something on our side didn’t load. Please try again in a moment.',
  secondary,
  heading = 'h1',
  className,
}: {
  error?: Error & { digest?: string };
  retry?: () => void;
  title?: string;
  message?: string;
  secondary: { href: string; label: string };
  /** h2 inside a page that already has its h1 (e.g. the account layout). */
  heading?: 'h1' | 'h2' | 'h3';
  className?: string;
}) {
  React.useEffect(() => {
    if (error && process.env.NODE_ENV === 'development') console.error(error);
  }, [error]);

  const Heading = heading;
  return (
    <div
      role="alert"
      data-error-state=""
      className={cn(
        'container-site flex flex-col items-center gap-4 pt-16 pb-20 text-center md:gap-5 md:pt-24 md:pb-28',
        className,
      )}
    >
      <Ornament />
      <Heading className="max-w-[560px] font-display text-[26px] leading-tight text-brown md:text-[32px]">
        {title}
      </Heading>
      <p className="max-w-[460px] text-[15px] leading-relaxed text-brown-soft">{message}</p>
      <div className="mt-2 flex w-full flex-col gap-2.5 md:w-auto md:flex-row md:gap-3">
        {retry ? (
          <Button onClick={() => retry()} className="h-[50px] w-full px-7 md:w-auto">
            Try again
          </Button>
        ) : null}
        <Button asChild variant="outline" className="h-[50px] w-full px-7 md:w-auto">
          <Link href={secondary.href}>{secondary.label}</Link>
        </Button>
      </div>
      {error?.digest ? <p className="text-xs text-brown-soft">Reference: {error.digest}</p> : null}
    </div>
  );
}

export type ErrorBoundaryProps = {
  error: Error & { digest?: string };
  retry: () => void;
};
