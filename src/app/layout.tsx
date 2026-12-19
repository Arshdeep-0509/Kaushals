import type { Metadata, Viewport } from 'next';

import { Providers } from '@/components/providers';
import { SITE_NAME } from '@/lib/constants';
import { colors } from '@/lib/design-tokens';
import { env } from '@/lib/env';

import { jost, playfair } from './fonts';
import { DEFAULT_DESCRIPTION, OG_DEFAULT_IMAGE } from '@/lib/seo';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  // Fallbacks only: every route builds its own with buildMetadata() (lib/seo.ts).
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_IN',
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    url: '/',
    images: [OG_DEFAULT_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    images: [OG_DEFAULT_IMAGE.url],
  },
  // Icon: src/app/icon.tsx (placeholder "K" monogram until the logo is final).
};

export const viewport: Viewport = {
  themeColor: colors.ivory,
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en-IN" className={`${playfair.variable} ${jost.variable} h-full`}>
      {/* Page chrome comes from the route groups: (site) and (checkout). */}
      <body className="flex min-h-full flex-col font-sans">
        <Providers
          checkoutPreview={env.USE_MOCK_DATA}
          analyticsDebug={env.USE_MOCK_DATA || process.env.NODE_ENV === 'development'}
        >
          {children}
        </Providers>
      </body>
    </html>
  );
}
