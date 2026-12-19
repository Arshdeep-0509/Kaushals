'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

import { useCart } from '@/components/cart/cart-provider';
import { useUI } from '@/components/layout/ui-provider';
import { notify } from '@/components/ui/notify';
import { useIsMobile } from '@/hooks/use-media-query';
import type { OrderLine } from '@/lib/account/types';
import { ROUTES } from '@/lib/constants';

/** Adds the same variant to the bag at today's price (the cart reprices and checks stock). */
export function BuyAgain({ line, className }: { line: OrderLine; className?: string }) {
  const cart = useCart();
  const ui = useUI();
  const router = useRouter();
  const isMobile = useIsMobile();
  const [pending, setPending] = React.useState(false);
  const { variantId } = line;
  if (!variantId) return null;

  const add = async () => {
    if (pending) return;
    setPending(true);
    const result = await cart.addToCart(variantId, 1, {
      productHandle: line.productHandle,
      title: line.title,
      productType: line.productType,
      colour: line.colour,
      size: line.size,
      image: line.image,
      price: line.price,
      compareAtPrice: null,
      quantityAvailable: 10, // unknown here; the server clamps to real stock
    });
    setPending(false);
    if (!result?.ok) return; // the cart already explained what went wrong
    notify('Added to bag', {
      description: `${line.title} · ${line.colour} · ${line.size}`,
      action: {
        label: 'View bag',
        onClick: () => (isMobile ? router.push(ROUTES.cart) : ui.openOverlay('cart')),
      },
    });
  };

  return (
    <button
      type="button"
      onClick={() => void add()}
      aria-disabled={pending || undefined}
      className={className}
    >
      {pending ? 'Adding…' : 'Buy again'}
      <span className="sr-only">
        {' '}
        {line.title}, {line.colour}, {line.size}
      </span>
    </button>
  );
}
