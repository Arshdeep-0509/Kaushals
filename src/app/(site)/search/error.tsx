'use client';

import { ErrorState, type ErrorBoundaryProps } from '@/components/common/error-state';
import { ROUTES } from '@/lib/constants';

export default function SearchError(props: ErrorBoundaryProps) {
  return (
    <ErrorState
      {...props}
      title="Search isn’t working right now"
      message="Please try again in a moment, or browse the collections instead."
      secondary={{ href: ROUTES.shop, label: 'Browse all products' }}
    />
  );
}
