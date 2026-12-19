'use client';

import { ErrorState, type ErrorBoundaryProps } from '@/components/common/error-state';
import { ROUTES } from '@/lib/constants';

export default function ProductError(props: ErrorBoundaryProps) {
  return (
    <ErrorState
      {...props}
      title="We couldn’t load this piece"
      message="Your bag and wishlist are safe. Please try again, or keep browsing."
      secondary={{ href: ROUTES.shop, label: 'Browse all products' }}
    />
  );
}
