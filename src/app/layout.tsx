import type { Metadata } from 'next';

import { SiteShell } from '@/components/layout';
import { Providers } from '@/components/providers';
import { env } from '@/lib/env';

import { jost, playfair } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
  title: { default: "Kaushal's", template: "%s · Kaushal's" },
  description: 'Indo-western womenswear — kurtis, lehengas and sarees.',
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
