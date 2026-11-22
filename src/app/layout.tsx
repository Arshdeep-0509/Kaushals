import type { Metadata, Viewport } from 'next';

import { SiteShell } from '@/components/layout/site-shell';
import { Providers } from '@/components/providers';
import { SITE_NAME } from '@/lib/constants';
import { colors } from '@/lib/design-tokens';
import { env } from '@/lib/env';

import { jost, playfair } from './fonts';
import './globals.css';

const DESCRIPTION =
  '[Site description — indo-western womenswear: kurtis, lehengas and sarees, made in India.]';

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_IN',
    title: SITE_NAME,
    description: DESCRIPTION,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: DESCRIPTION,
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
    <html lang="en" className={`${playfair.variable} ${jost.variable} h-full`}>
      {/* Below md the fixed tab bar (64px + safe area) must never cover content. */}
      <body className="flex min-h-full flex-col pb-[calc(4rem+1px+env(safe-area-inset-bottom))] font-sans md:pb-0">
        <Providers>
          <SiteShell>{children}</SiteShell>
        </Providers>
      </body>
    </html>
  );
}
