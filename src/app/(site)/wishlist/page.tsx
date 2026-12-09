import type { Metadata } from 'next';
import Link from 'next/link';

import { ROUTES } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Wishlist',
  robots: { index: false, follow: true },
};

/** Stub: Prompt 23 builds the wishlist page (cards from getWishlistCards). */
export default function WishlistPage() {
  return (
    <div className="container-site section-y">
      <h1 className="text-h1">Wishlist</h1>
      <p className="mt-3 text-body text-brown-soft">
        Your saved pieces will appear here.{' '}
        <Link href={ROUTES.shop} className="text-brown underline underline-offset-4">
          Continue shopping
        </Link>
      </p>
    </div>
  );
}
