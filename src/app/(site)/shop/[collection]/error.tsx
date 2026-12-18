'use client';

import { ErrorState, type ErrorBoundaryProps } from '@/components/common/error-state';
import { ROUTES } from '@/lib/constants';

/** Collection pages (and /shop): retry, or go back to All Products. */
export default function CollectionError(props: ErrorBoundaryProps) {
  return (
    <ErrorState
      {...props}
      title="Something went wrong loading this collection"
      message="Your bag and wishlist are safe. Please try again in a moment."
      secondary={{ href: ROUTES.shop, label: 'Back to all products' }}
    />
  );
}
