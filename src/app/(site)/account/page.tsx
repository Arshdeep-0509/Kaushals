import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, Heart } from 'lucide-react';

import { ROUTES } from '@/lib/constants';

export const metadata: Metadata = { title: 'Account' };

/** Stub: Prompt 25 builds the dashboard. The Wishlist tile is linked already. */
export default function AccountPage() {
  return (
    <div className="container-site section-y">
      <h1 className="text-h1">Account</h1>
      <ul className="mt-8 grid max-w-[720px] gap-4 sm:grid-cols-2">
        <li>
          <Link
            href={`${ROUTES.wishlist}?from=account`}
            className="flex min-h-20 items-center gap-4 border border-line bg-white px-5 py-4 text-brown transition-colors duration-(--duration-fast) ease-luxe hover:border-brown"
          >
            <Heart className="size-5 text-gold-deep" strokeWidth={1.4} aria-hidden />
            <span className="flex flex-1 flex-col">
              <span className="font-display text-lg">Wishlist</span>
              <span className="text-sm text-brown-soft">Pieces you have saved</span>
            </span>
            <ChevronRight className="size-5" strokeWidth={1.4} aria-hidden />
          </Link>
        </li>
      </ul>
    </div>
  );
}
