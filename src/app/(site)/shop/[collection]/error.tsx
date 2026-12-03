'use client';

import * as React from 'react';
import Link from 'next/link';

import { Ornament } from '@/components/common/ornament';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';

/** Error boundary for collection pages: retry, or go back to All Products. */
export default function CollectionError({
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
    <div className="container-site flex flex-col items-center gap-4 pt-16 pb-20 text-center md:gap-5 md:pt-24 md:pb-28">
      <Ornament />
      <h1 className="max-w-[560px] font-display text-[26px] leading-tight text-brown md:text-[32px]">
        Something went wrong loading this collection
      </h1>
      <p className="text-[15px] text-brown-soft">Please try again in a moment.</p>
      <div className="mt-2 flex w-full flex-col gap-2.5 md:w-auto md:flex-row md:gap-3">
        <Button onClick={() => retry()} className="h-[50px] w-full px-7 md:w-auto">
          Try again
        </Button>
        <Button asChild variant="outline" className="h-[50px] w-full px-7 md:w-auto">
          <Link href={ROUTES.shop}>Back to all products</Link>
        </Button>
      </div>
    </div>
  );
}
