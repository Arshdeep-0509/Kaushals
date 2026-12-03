import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';

import { Wordmark } from '@/components/common/wordmark';
import { ROUTES } from '@/lib/constants';

/**
 * Checkout's own minimal frame (no site header, footer, tab bar or overlays), like
 * Shopify's checkout: wordmark and a bag link back to /cart.
 */
export default function CheckoutLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-ivory text-brown">
      <a
        href="#main"
        className="sr-only z-(--z-toast) bg-brown px-4 py-3 text-label text-ivory focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="border-b border-gold-soft">
        <div className="mx-auto grid h-16 max-w-[1200px] grid-cols-[44px_1fr_44px] items-center px-2 md:flex md:h-21 md:justify-between md:px-[clamp(16px,3vw,40px)]">
          <span aria-hidden className="md:hidden" />
          <Wordmark className="justify-self-center [font-size:20px]! md:[font-size:26px]!" />
          <Link
            href={ROUTES.cart}
            aria-label="Back to bag"
            className="grid size-11 place-items-center text-brown hover:text-ink"
          >
            <ShoppingBag className="size-5" strokeWidth={1.4} aria-hidden />
          </Link>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
    </div>
  );
}
