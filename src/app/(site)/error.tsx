'use client';

import { ErrorState, type ErrorBoundaryProps } from '@/components/common/error-state';
import { ROUTES } from '@/lib/constants';

/** Any storefront page: the header, footer and tab bar stay usable around it. */
export default function SiteError(props: ErrorBoundaryProps) {
  return <ErrorState {...props} secondary={{ href: ROUTES.home, label: 'Back to home' }} />;
}
