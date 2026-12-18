'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Heart, ShoppingBag } from 'lucide-react';

import { ProductCard } from '@/components/common/product-card';
import { ProductGrid } from '@/components/common/product-grid';
import { ProductRail } from '@/components/common/product-rail';
import { Button } from '@/components/ui/button';
import { notify } from '@/components/ui/notify';
import type { Cart, CartLine } from '@/lib/cart/types';
import { ROUTES } from '@/lib/constants';
import type { ProductCardData } from '@/lib/types';
import { cn, formatINR } from '@/lib/utils';

import { CartLineItem } from './cart-line';
import { useCart } from './cart-provider';
import {
  CheckoutButton,
  hasSoldOutLines,
  OrderSummary,
  PriceDetails,
  SOLD_OUT_MESSAGE,
  totalSavings,
  TrustRow,
} from './cart-summary';
import { DiscountCodeForm } from './discount-code';
import { FreeShippingProgress } from './free-shipping';
import { OrderNote } from './order-note';
import { WishlistBadge } from '@/components/wishlist/wishlist-badge';
import { useMoveToWishlist } from '@/components/wishlist/use-move-to-wishlist';
import { BottomBar } from '@/components/layout/bottom-bar';
import { pieceLabel, toast } from '@/lib/toast';

const CARD_SIZES = '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw';

/** Mobile top bar (the site header hides below md on this page): back, title, wishlist. */
function BagTopBar({ count }: { count: number }) {
  const router = useRouter();
  return (
    <div className="sticky top-0 z-(--z-header) grid h-14 grid-cols-[44px_1fr_44px] items-center border-b border-gold-soft bg-white px-1.5 md:hidden">
      <button
        type="button"
        aria-label="Back"
        onClick={() => (window.history.length > 1 ? router.back() : router.push(ROUTES.home))}
        className="grid size-11 cursor-pointer place-items-center text-brown"
      >
        <ChevronLeft className="size-[22px]" strokeWidth={1.4} aria-hidden />
      </button>
      <h1 className="text-center font-display text-xl text-brown">
        Your Bag{' '}
        <span className="font-sans text-[13px] text-brown-soft">
          ({count})<span className="sr-only"> {count === 1 ? 'item' : 'items'}</span>
        </span>
      </h1>
      <Link
        href={ROUTES.wishlist}
        aria-label="Wishlist"
        className="relative grid size-11 cursor-pointer place-items-center text-brown"
      >
        <Heart className="size-5" strokeWidth={1.4} aria-hidden />
        <WishlistBadge className="top-1.5 right-0.5" />
      </Link>
    </div>
  );
}

export function EmptyBag({ bestsellers }: { bestsellers: ProductCardData[] }) {
  return (
    <div className="container-site flex flex-col items-center pt-12 pb-16 text-center md:pt-16 lg:pt-12 lg:pb-24">
      {/* The tab bar is hidden on /cart, except for an empty bag (nothing to check out). */}
      <span hidden data-show-tab-bar="" />
      <ShoppingBag className="size-12 text-gold-deep" strokeWidth={1} aria-hidden />
      <h2 className="mt-4 font-display text-2xl text-brown">Your bag is empty</h2>
      <p className="mt-2 text-[15px] text-brown-soft">Begin with one of our collections.</p>
      <Button asChild className="mt-6 h-[50px] w-full max-w-[320px] md:w-auto md:px-10">
        <Link href={ROUTES.shop}>Start shopping</Link>
      </Button>
      {bestsellers.length ? (
        <ProductGrid
          aria-label="Bestsellers"
          className="mt-12 w-full text-left"
          columns={{ base: 2, md: 4, lg: 4 }}
        >
          {bestsellers.slice(0, 4).map((card) => (
            <ProductCard key={card.handle} product={card} variant="responsive" sizes={CARD_SIZES} />
          ))}
        </ProductGrid>
      ) : null}
    </div>
  );
}

/**
 * The bag page. md+: title, lines (with free-shipping card and order note) beside a sticky
 * Order Summary. Mobile: own top bar, compact lines, discount and note, price details,
 * trust row, a "You May Also Like" rail, and a sticky checkout bar.
 */
export function CartPage({
  initialCart,
  recommendations,
}: {
  initialCart: Cart;
  recommendations: ProductCardData[];
}) {
  const cart = useCart();
  const { seed } = cart;
  React.useEffect(() => seed(initialCart), [seed, initialCart]);

  const current = cart.cart ?? initialCart;
  const [busy, setBusy] = React.useState<ReadonlySet<string>>(new Set());

  const track = async (lineId: string, run: () => Promise<unknown>) => {
    setBusy((s) => new Set(s).add(lineId));
    try {
      await run();
    } finally {
      setBusy((s) => {
        const next = new Set(s);
        next.delete(lineId);
        return next;
      });
    }
  };

  const remove = (line: CartLine) =>
    track(line.id, async () => {
      const result = await cart.removeLine(line.id);
      if (!result?.ok) return;
      const { variantId, ...preview } = line.merchandise;
      toast.removedWithUndo(
        'Removed',
        () => void cart.addToCart(variantId, line.quantity, preview),
        pieceLabel(line.merchandise, line.merchandise),
      );
    });

  const moveToWishlist = useMoveToWishlist();
  const moveLine = (line: CartLine) =>
    track(line.id, async () => {
      const undo = await moveToWishlist(line);
      if (!undo) return;
      notify('Moved to wishlist', {
        description: `${line.merchandise.title} · ${line.merchandise.colour}`,
        action: { label: 'Undo', onClick: undo },
      });
    });

  const inBag = new Set(current.lines.map((l) => l.merchandise.productHandle));
  const suggestions = recommendations.filter((c) => !inBag.has(c.handle));
  const count = current.totalQuantity;
  const blocked = hasSoldOutLines(current);
  const saved = totalSavings(current);

  if (current.lines.length === 0) {
    return (
      <>
        <BagTopBar count={0} />
        {/* Mobile has its h1 in the top bar. */}
        <h1 className="container-site hidden pt-10 text-h1 md:block lg:pt-12">Your Bag</h1>
        <EmptyBag bestsellers={recommendations} />
      </>
    );
  }

  return (
    <>
      <BagTopBar count={count} />
      <FreeShippingProgress cart={current} variant="strip" className="md:hidden" />

      <div className="pb-28 md:container-site md:pt-10 md:pb-16 lg:pt-12 lg:pb-24">
        <div className="hidden md:block">
          <h1 className="text-h1">Your Bag</h1>
          <p className="mt-2 mb-8 text-sm text-brown-soft">
            {count} {count === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="md:grid md:grid-cols-[minmax(0,1fr)_300px] md:items-start md:gap-8 lg:flex lg:flex-wrap lg:gap-12">
          <section
            aria-label="Bag items"
            aria-busy={cart.isUpdating || undefined}
            className="min-w-0 lg:flex-[999_1_560px]"
          >
            <FreeShippingProgress cart={current} variant="card" className="mb-2 hidden md:flex" />
            <div className="px-4 md:px-0">
              {current.lines.map((line) => (
                <CartLineItem
                  key={line.id}
                  line={line}
                  busy={busy.has(line.id)}
                  onQuantity={(quantity) =>
                    void track(line.id, () => cart.updateLine(line.id, quantity))
                  }
                  onSize={(variantId) =>
                    void track(line.id, () => cart.updateLine(line.id, line.quantity, variantId))
                  }
                  onRemove={() => void remove(line)}
                  onWishlist={() => void moveLine(line)}
                />
              ))}
            </div>

            {/* Mobile: discount, note, price details, trust. md+: note only (the rest is in the summary). */}
            <div className="flex flex-col gap-3.5 px-4 pt-5 md:hidden">
              <DiscountCodeForm cart={current} collapsible />
              <OrderNote initial={current.note} label="Gift message / order note" />
              <PriceDetails cart={current} />
              <TrustRow />
            </div>
            <div className="hidden max-w-[520px] pt-7 md:block">
              <OrderNote initial={current.note} label="Order note (optional)" />
            </div>
          </section>

          <OrderSummary
            cart={current}
            className="hidden md:sticky md:top-[calc(84px+16px)] md:flex lg:top-[calc(84px+24px)] lg:max-w-[420px] lg:flex-[1_1_340px] [:root:has(header[data-hidden])_&]:md:top-4 [:root:has(header[data-hidden])_&]:lg:top-6"
          />
        </div>

        {suggestions.length ? (
          <section aria-labelledby="bag-suggestions" className="pt-10 md:pt-16 lg:pt-[72px]">
            <h2
              id="bag-suggestions"
              className="mb-3.5 px-5 font-display text-[22px] text-brown md:mb-8 md:px-0 md:text-center md:text-[30px] lg:text-[clamp(26px,2.6vw,36px)]"
            >
              You May Also Like
            </h2>
            <ProductRail
              label="You may also like"
              itemBasis={{ base: '44%' }}
              arrows={false}
              className="md:hidden"
              trackClassName="gap-3"
            >
              {suggestions.slice(0, 6).map((card) => (
                <ProductCard key={card.handle} product={card} variant="compact" sizes="44vw" />
              ))}
            </ProductRail>
            <ProductGrid
              aria-label="You may also like"
              className="hidden md:grid"
              itemClassName={(index) => (index === 3 ? 'md:hidden lg:block' : undefined)}
            >
              {suggestions.slice(0, 4).map((card) => (
                <ProductCard
                  key={card.handle}
                  product={card}
                  variant="responsive"
                  sizes={CARD_SIZES}
                />
              ))}
            </ProductGrid>
          </section>
        ) : null}
      </div>

      {/* Mobile: sticky checkout bar. */}
      <BottomBar className="fixed inset-x-0 bottom-0 z-(--z-tabbar) border-t border-gold-soft bg-white px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+10px)] shadow-bar md:hidden">
        {blocked ? (
          <p id="checkout-blocked-mobile" role="alert" className="pb-2 text-[13px] text-sale">
            {SOLD_OUT_MESSAGE}
          </p>
        ) : null}
        <div className="flex items-center gap-3.5">
          <div className="flex flex-col">
            <span className="text-lg font-medium tabular-nums">
              <span className="sr-only">Total </span>
              {formatINR(current.cost.total.amount)}
            </span>
            {saved > 0 ? (
              <span className="text-xs text-success">Saving {formatINR(saved)}</span>
            ) : null}
          </div>
          <CheckoutButton
            cart={current}
            label="Checkout"
            messageId="checkout-blocked-mobile"
            className={cn('h-[52px] flex-1 text-sm font-medium tracking-[0.2em] uppercase')}
          />
        </div>
      </BottomBar>
    </>
  );
}
