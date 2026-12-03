import type { Metadata } from 'next';

import { NotFoundContent } from '@/components/layout/not-found-content';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

/** notFound() inside site pages: rendered within the (site) layout and its chrome. */
export default function NotFound() {
  return <NotFoundContent />;
}
