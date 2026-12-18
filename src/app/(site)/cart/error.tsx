'use client';

import { ErrorState, type ErrorBoundaryProps } from '@/components/common/error-state';
import { ROUTES } from '@/lib/constants';

export default function CartError(props: ErrorBoundaryProps) {
  return (
    <ErrorState
      {...props}
      title="We couldn’t load your bag"
      message="Nothing in it has been lost. Please try again in a moment."
      secondary={{ href: ROUTES.shop, label: 'Continue shopping' }}
    />
  );
}
