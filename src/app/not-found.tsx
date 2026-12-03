import type { Metadata } from 'next';

import { NotFoundContent } from '@/components/layout/not-found-content';
import { SiteFrame } from '@/components/layout/site-frame';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

/**
 * Unmatched URLs anywhere. This renders outside the (site) layout, so it brings the site
 * chrome itself. notFound() inside site pages uses (site)/not-found.tsx instead.
 */
export default function NotFound() {
  return (
    <SiteFrame>
      <NotFoundContent />
    </SiteFrame>
  );
}
