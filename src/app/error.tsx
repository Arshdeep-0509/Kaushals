'use client';

import { ErrorState, type ErrorBoundaryProps } from '@/components/common/error-state';
import { Wordmark } from '@/components/common/wordmark';
import { ROUTES } from '@/lib/constants';

/**
 * Errors outside the storefront pages (checkout, or the site layout itself). The site
 * chrome may be what failed, so this brings only a minimal header.
 */
export default function RootError(props: ErrorBoundaryProps) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex h-15 items-center justify-center border-b border-gold-soft md:h-21">
        <Wordmark />
      </header>
      <main id="main" className="flex-1">
        <ErrorState {...props} secondary={{ href: ROUTES.home, label: 'Back to home' }} />
      </main>
    </div>
  );
}
