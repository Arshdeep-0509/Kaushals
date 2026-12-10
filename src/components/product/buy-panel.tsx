'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Check, ShoppingBag, X } from 'lucide-react';

import { useCart } from '@/components/cart/cart-provider';
import { useUI } from '@/components/layout/ui-provider';
import { Button } from '@/components/ui/button';
import { notify } from '@/components/ui/notify';
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { WishlistButton } from '@/components/wishlist/wishlist-button';
import { useIsMobile } from '@/hooks/use-media-query';
import { ROUTES } from '@/lib/constants';
import type { SizeChart } from '@/lib/types';
import { cn, discountPercent, formatINR } from '@/lib/utils';

import { DeliveryCheck } from './delivery-check';
import { NotifyMe } from './notify-me';
import { ProductAccordions, ProductFacts } from './product-details';
import { ColourPicker, SizePicker, type SizeOption } from './option-pickers';
import { useProduct } from './product-provider';
import { SizeGuide } from './size-guide';

const ADDED_MS = 2000;
/** md+: let the green "Added" register before the drawer covers the page. */
const DRAWER_DELAY_MS = 600;
const LOW_STOCK = 3;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The product's buying panel: eyebrow + H1, price for the selected variant, colour and size
 * radios, Add to bag + wishlist (or Notify me for a sold-out size), delivery check.
 * Below md a sticky buy bar takes over once the in-panel button scrolls away.
 */
export function BuyPanel({
  sizeChart,
  descriptionHtml,
}: {
  sizeChart: SizeChart | null;
  /** Sanitised on the server. */
  descriptionHtml: string;
}) {
  const { product, colour, size, variant, priceVariant, images, setColour, setSize } = useProduct();
  const cart = useCart();
  const ui = useUI();
  const router = useRouter();
  const isMobile = useIsMobile();

  const [pending, setPending] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [shake, setShake] = React.useState(false);
  const [added, setAdded] = React.useState(false);
  const [guideOpen, setGuideOpen] = React.useState(false);
  const sizesRef = React.useRef<HTMLDivElement>(null);
  const actionsRef = React.useRef<HTMLDivElement>(null);
  const timers = React.useRef<number[]>([]);

  React.useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const inColour = product.variants.filter((v) => v.colour === colour);
  const sizes: SizeOption[] = (product.options.find((o) => o.name === 'Size')?.values ?? []).map(
    (name) => {
      const v = inColour.find((x) => x.size === name);
      return { size: name, available: !!v?.available, quantity: v?.quantityAvailable ?? 0 };
    },
  );
  const soldOutColours = new Set(
    (product.options.find((o) => o.name === 'Colour')?.values ?? []).filter(
      (c) => !product.variants.some((v) => v.colour === c && v.available),
    ),
  );

  const price = priceVariant?.price;
  const compare = priceVariant?.compareAtPrice ?? null;
  const off = price ? discountPercent(price, compare) : null;
  const isNew = product.tags.includes('new-arrival');

  // A chosen size that is sold out in this colour: Notify me instead of Add to bag.
  const variantSoldOut = !!variant && !variant.available;
  const notifySize = pending ?? (variantSoldOut ? size : null);
  const notifyVariant = inColour.find((v) => v.size === notifySize);
  const inlineNotify = notifySize && (!isMobile || (!pending && variantSoldOut));
  const lowStock =
    variant?.available && variant.quantityAvailable <= LOW_STOCK
      ? `Only ${variant.quantityAvailable} left in ${variant.size}`
      : null;

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const askForSize = () => {
    setError('Please select a size');
    setShake(true);
    sizesRef.current?.scrollIntoView({
      block: 'center',
      behavior: reducedMotion() ? 'instant' : 'smooth',
    });
  };

  const addToBag = async () => {
    if (!size || !variant) {
      askForSize();
      return;
    }
    if (!variant.available) return;
    const result = await cart.addToCart(variant.id, 1, {
      productHandle: product.handle,
      title: product.title,
      productType: product.productType,
      colour,
      size,
      image: variant.image ?? images[0] ?? null,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      quantityAvailable: variant.quantityAvailable,
    });
    // Failures (e.g. sold out since the page loaded) are already toasted by the cart.
    if (!result?.ok) return;
    setAdded(true);
    later(() => setAdded(false), ADDED_MS);
    if (isMobile) {
      notify('Added to bag', {
        description: `${product.title} · ${colour} · ${size}`,
        action: { label: 'View bag', onClick: () => router.push(ROUTES.cart) },
      });
    } else {
      later(() => ui.openOverlay('cart'), DRAWER_DELAY_MS);
    }
  };

  // Saved with the colour (and size, once picked) the shopper is looking at.
  const wishlistOptions = {
    colour,
    variantId: size ? variant?.id : undefined,
    price: priceVariant?.price.amount,
    available: variant ? variant.available : product.variants.some((v) => v.available),
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-[22px]">
      {/* 1 · Title */}
      <div className="flex flex-col gap-2 lg:gap-2.5">
        <p className="text-[11px] font-medium tracking-[0.24em] text-brown-soft uppercase lg:text-xs lg:tracking-[0.26em]">
          {product.productType}
          {isNew ? ' · New arrival' : ''}
        </p>
        <h1 className="font-display text-[26px] leading-tight md:text-[28px] lg:text-[clamp(28px,2.6vw,38px)] lg:leading-[1.2]">
          {product.title}
        </h1>

        {/* 2 · Price (announced when the variant changes it) */}
        {price ? (
          <div
            aria-live="polite"
            aria-atomic
            className="flex flex-wrap items-baseline gap-2 lg:gap-2.5"
          >
            <span className="text-[19px] font-medium lg:text-xl">
              <span className="sr-only">Price </span>
              {formatINR(price.amount)}
            </span>
            {off !== null && compare ? (
              <>
                <s className="text-sm text-brown-soft lg:text-[15px]">
                  <span className="sr-only">Original price </span>MRP {formatINR(compare.amount)}
                </s>
                <span className="text-sm font-medium text-sale lg:text-[15px]">({off}% OFF)</span>
              </>
            ) : null}
          </div>
        ) : null}
        <p className="text-xs text-brown-soft lg:text-[13px]">Inclusive of all taxes</p>
      </div>
      <hr className="hidden border-gold-soft lg:block" />

      {/* 3 · Colour */}
      <ColourPicker
        swatches={product.swatches}
        value={colour}
        soldOut={soldOutColours}
        onChange={(next) => {
          setPending(null);
          setColour(next);
        }}
      />

      {/* 4 · Size */}
      <SizePicker
        ref={sizesRef}
        options={sizes}
        value={size}
        pending={pending}
        error={error}
        shake={shake}
        onAnimationEnd={() => setShake(false)}
        onSelect={(next) => {
          setPending(null);
          setError(null);
          setSize(next);
        }}
        onSoldOut={(next) => {
          setError(null);
          setPending(next);
        }}
        onSizeGuide={() => setGuideOpen(true)}
        lowStock={lowStock}
      />

      {/* 5 · Actions, or Notify me for a sold-out size */}
      <div ref={actionsRef}>
        {inlineNotify && notifyVariant ? (
          <NotifyMe
            handle={product.handle}
            variantId={notifyVariant.id}
            size={notifyVariant.size}
          />
        ) : (
          <div className="flex gap-2.5">
            <Button
              onClick={addToBag}
              aria-live="polite"
              className={cn(
                'h-[54px] flex-1 text-sm font-medium tracking-[0.2em] uppercase lg:h-14 lg:tracking-[0.22em]',
                added && 'bg-success hover:bg-success',
              )}
            >
              {added ? (
                <>
                  <Check className="size-[18px]" strokeWidth={1.4} aria-hidden />
                  Added
                </>
              ) : (
                'Add to bag'
              )}
            </Button>
            <WishlistButton handle={product.handle} variant="outline" options={wishlistOptions} />
          </div>
        )}
      </div>

      {/* 6 · Delivery */}
      <DeliveryCheck />

      {/* 7 · Facts and details */}
      <ProductFacts product={product} variant={variant} />
      <ProductAccordions
        product={product}
        descriptionHtml={descriptionHtml}
        onSizeGuide={sizeChart ? () => setGuideOpen(true) : undefined}
      />

      {sizeChart ? (
        <SizeGuide chart={sizeChart} open={guideOpen} onOpenChange={setGuideOpen} />
      ) : null}

      {/* Mobile: Notify me in a bottom sheet. */}
      {isMobile ? (
        <Sheet open={!!pending} onOpenChange={(open) => !open && setPending(null)}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            aria-describedby={undefined}
            className="gap-4 px-5 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+24px)]"
          >
            <div className="flex items-center justify-between">
              <SheetTitle className="text-[13px] font-medium tracking-[0.22em] uppercase">
                Notify me
              </SheetTitle>
              <SheetClose className="grid size-11 cursor-pointer place-items-center text-brown">
                <X className="size-5" strokeWidth={1.4} aria-hidden />
                <span className="sr-only">Close</span>
              </SheetClose>
            </div>
            {notifyVariant ? (
              <NotifyMe
                handle={product.handle}
                variantId={notifyVariant.id}
                size={notifyVariant.size}
                stacked
              />
            ) : null}
          </SheetContent>
        </Sheet>
      ) : null}

      <StickyBuyBar
        actionsRef={actionsRef}
        label={
          variantSoldOut ? `Notify me · ${size}` : size ? `Add to bag · ${size}` : 'Select size'
        }
        added={added}
        onBuy={() => (variantSoldOut && size ? setPending(size) : addToBag())}
        wishlist={
          <WishlistButton
            handle={product.handle}
            variant="outline"
            size="sm"
            options={wishlistOptions}
          />
        }
      />
    </div>
  );
}

/**
 * Mobile only: fixed bottom bar (wishlist + "Add to bag · M"). Shows once the panel's own
 * buttons scroll out of view and hides while the footer is visible.
 */
function StickyBuyBar({
  actionsRef,
  label,
  added,
  onBuy,
  wishlist,
}: {
  actionsRef: React.RefObject<HTMLDivElement | null>;
  label: string;
  added: boolean;
  onBuy: () => void;
  /** The wishlist heart (shares state with the panel's). */
  wishlist: React.ReactNode;
}) {
  const [actionsVisible, setActionsVisible] = React.useState(true);
  const [footerVisible, setFooterVisible] = React.useState(false);

  React.useEffect(() => {
    const actions = actionsRef.current;
    if (!actions) return;
    const seen = new Map<Element, boolean>();
    const footers = [...document.querySelectorAll('footer')];
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) seen.set(entry.target, entry.isIntersecting);
      setActionsVisible(seen.get(actions) ?? false);
      setFooterVisible(footers.some((f) => seen.get(f)));
    });
    observer.observe(actions);
    footers.forEach((f) => observer.observe(f));
    return () => observer.disconnect();
  }, [actionsRef]);

  const shown = !actionsVisible && !footerVisible;

  return (
    <div
      aria-hidden={!shown || undefined}
      inert={!shown}
      className={cn(
        'fixed inset-x-0 bottom-0 z-(--z-tabbar) flex gap-2.5 border-t border-gold-soft bg-white px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+10px)] shadow-bar md:hidden',
        'transition-[translate] duration-(--duration-base) ease-luxe',
        shown ? 'translate-y-0' : 'translate-y-full',
      )}
    >
      {wishlist}
      <Button
        onClick={onBuy}
        className={cn(
          'h-[52px] flex-1 text-sm font-medium tracking-[0.2em] uppercase',
          added && 'bg-success hover:bg-success',
        )}
      >
        {added ? (
          <Check className="size-[18px]" strokeWidth={1.4} aria-hidden />
        ) : (
          <ShoppingBag className="size-[18px]" strokeWidth={1.4} aria-hidden />
        )}
        {added ? 'Added' : label}
      </Button>
    </div>
  );
}
