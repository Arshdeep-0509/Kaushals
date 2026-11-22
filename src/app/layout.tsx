import type { Metadata } from 'next';

import { Providers } from '@/components/providers';

import { jost, playfair } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: "Kaushal's", template: "%s · Kaushal's" },
  description: 'Indo-western womenswear — kurtis, lehengas and sarees.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${playfair.variable} ${jost.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
