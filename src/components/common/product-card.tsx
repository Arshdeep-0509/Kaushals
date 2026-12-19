'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { WishlistButton } from '@/components/wishlist/wishlist-button';
import { useCart } from '@/components/cart/cart-provider';
import { useUI } from '@/components/layout/ui-provider';
import { useIsMobile, useMediaQuery } from '@/hooks/use-media-query';
import { ROUTES } from '@/lib/constants';
import type { ProductCardData } from '@/lib/types';
import { cn } from '@/lib/utils';

import { CardImageSlider } from './card-image-slider';
import { CardImageSwiper } from './card-image-swiper';
import { ColorDots } from './color-dots';
import { ImagePlaceholder } from './image-placeholder';
import { PriceTag } from './price-tag';
import { ProductBadge } from './product-badge';
import { toast } from '@/lib/toast';
import { SharedImage } from '@/components/motion/shared-image';
import { useItemList } from '@/components/analytics/tracked-list';
import { itemFromCard, track } from '@/lib/analytics';

export type QuickAddHandler = (product: ProductCardData, size: string) => void;

type ProductCardProps = {
  product: ProductCardData;
  /**
   * compact: mobile/tablet grids and carousels (16px name, tighter gaps).
   * responsive: compact below lg, default from lg (one card set for every breakpoint).
   */
  variant?: 'default' | 'compact' | 'responsive';
  /** Preload the primary image (first row above the fold). */
  priority?: boolean;
  /** Hover quick-add bar. Only rendered on hover-capable devices. */
  showQuickAdd?: boolean;
  href?: string;
  onQuickAdd?: QuickAddHandler;
  /**
   * Listing pages: on hover, arrows slide through every product image instead of the
   * second-image swap. Hover-capable devices only.
   */
  imageSlider?: boolean;
  /**
   * Grids: on touch screens, swipe the photo through every product image. Leave it off in
   * sideways rails, where a swipe moves the rail.
   */
  imageSwipe?: boolean;
  /** next/image sizes for the card image. */
  sizes?: string;
  className?: string;
};

const DEFAULT_SIZES = '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw';

const VARIANT_CLASSES = {
  default: { card: 'gap-3.5', info: 'gap-1.5', name: 'text-19' },
  compact: { card: 'gap-2.5', info: 'gap-1', name: 'text-base' },
  responsive: {
    card: 'gap-2.5 lg:gap-3.5',
    info: 'gap-1 lg:gap-1.5',
    name: 'text-base lg:text-19',
  },
} as const;

/** 1 → 1.03 over 600ms on hover. The wrapper clips it; never under reduced motion. */
const imageZoom =
  'transition-[scale] duration-(--duration-slow) ease-luxe motion-safe:group-hover/card:scale-[1.03]';

/*
 * One stretched link (first in the DOM) covers the whole card, so the card is a single tab
 * stop and its accessible name is the product name. Wishlist and size buttons sit above it.
 */
export function ProductCard({
  product,
  variant = 'default',
  priority = false,
  showQuickAdd = true,
  href,
  onQuickAdd,
  imageSlider = false,
  imageSwipe = false,
  sizes = DEFAULT_SIZES,
  className,
}: ProductCardProps) {
  const router = useRouter();
  const cart = useCart();
  const ui = useUI();
  const isMobile = useIsMobile();
  const nameId = React.useId();
  const canHover = useMediaQuery('(hover: hover)');
  // Some Android phones also report hover, so a coarse pointer counts as touch too.
  const isTouch = useMediaQuery('(hover: none), (pointer: coarse)');
  const sizing = VARIANT_CLASSES[variant];
  const link = href ?? ROUTES.product(product.handle);
  const [primary, secondary] = product.images;
  const swipes = imageSwipe && isTouch && product.images.length > 1;
  const allSoldOut = product.sizes.length > 0 && product.sizes.every((s) => !s.available);

  // Names this card's image for the morph into the product gallery while it opens; cleared
  // afterwards so another card showing the same product can take part next time.
  const [opening, setOpening] = React.useState(false);
  React.useEffect(() => {
    if (!opening) return;
    const timer = window.setTimeout(() => setOpening(false), 1500);
    return () => window.clearTimeout(timer);
  }, [opening]);
  const list = useItemList();
  const openWithMorph = () => {
    setOpening(true);
    if (list) {
      const index = list.products.findIndex((p) => p.handle === product.handle);
      const info = { item_list_id: list.item_list_id, item_list_name: list.item_list_name };
      track('select_item', {
        ...info,
        items: [itemFromCard(product, index >= 0 ? index : undefined, info)],
      });
    }
  };

  const handleQuickAdd = async (size: string) => {
    if (onQuickAdd) {
      onQuickAdd(product, size);
      return;
    }
    const option = product.sizes.find((s) => s.size === size);
    if (!option?.variantId) return;
    const colour = option.colour ?? product.swatches[0]?.name ?? '';
    const result = await cart.addToCart(option.variantId, 1, {
      productHandle: product.handle,
      title: product.title,
      productType: product.productType,
      colour,
      size,
      image: primary ?? null,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      // Unknown on a card; the server clamps to real stock.
      quantityAvailable: 10,
    });
    if (!result?.ok) return; // the cart already explained what went wrong
    // md+: open the drawer. Mobile: the full bag page.
    toast.addedToBag(product, { colour, size }, () =>
      isMobile ? router.push(ROUTES.cart) : ui.openOverlay('cart'),
    );
  };

  return (
    <article
      aria-labelledby={nameId}
      className={cn('group/card relative flex flex-col', sizing.card, className)}
    >
      <Link
        href={link}
        aria-labelledby={nameId}
        onClick={openWithMorph}
        className="absolute inset-0 z-[1]"
      >
        {swipes ? <CardImageSwiper images={product.images} sizes={sizes} /> : null}
      </Link>

      <div className="relative overflow-hidden">
        <SharedImage handle={product.handle} active={opening}>
          <ImagePlaceholder
            ratio="3/4"
            image={primary ?? { url: null, alt: product.title, width: 3, height: 4 }}
            sizes={sizes}
            priority={priority}
            className={imageZoom}
          />
        </SharedImage>

        {swipes ? null : canHover && imageSlider && product.images.length > 1 ? (
          <CardImageSlider
            images={product.images}
            sizes={sizes}
            describedBy={nameId}
            imageClassName={imageZoom}
          />
        ) : canHover && secondary ? (
          <div
            aria-hidden
            className="absolute inset-0 opacity-0 transition-opacity duration-(--duration-base) ease-luxe group-hover/card:opacity-100"
          >
            <ImagePlaceholder
              ratio="3/4"
              tone="sand"
              image={secondary}
              sizes={sizes}
              className={imageZoom}
            />
          </div>
        ) : null}

        <ProductBadge
          badge={product.badge}
          className="pointer-events-none absolute top-3 left-3 z-[2]"
        />

        <WishlistButton
          handle={product.handle}
          describedBy={nameId}
          options={{
            price: product.price.amount,
            available: product.sizes.some((s) => s.available),
          }}
          className="absolute top-1 right-1 z-[2]"
        />

        {showQuickAdd && canHover && product.sizes.length > 0 ? (
          <div
            className={cn(
              'absolute inset-x-0 bottom-0 z-[2] flex flex-col gap-2 bg-ivory/96 p-3',
              'invisible translate-y-full opacity-0',
              // Visibility transitions only on hide; on show it flips at once so the sizes are
              // focusable the instant focus enters the card.
              'transition-[translate,opacity,visibility] duration-(--duration-base) ease-luxe',
              'group-focus-within/card:visible group-focus-within/card:translate-y-0 group-focus-within/card:opacity-100 group-focus-within/card:transition-[translate,opacity]',
              'group-hover/card:visible group-hover/card:translate-y-0 group-hover/card:opacity-100 group-hover/card:transition-[translate,opacity]',
            )}
          >
            <p className="text-center text-11 font-medium tracking-[0.18em] text-brown uppercase">
              {allSoldOut ? 'Sold out' : 'Quick add · select size'}
            </p>
            <div className="grid grid-cols-6 gap-1">
              {product.sizes.map(({ size, available }) => (
                <button
                  key={size}
                  type="button"
                  disabled={!available}
                  aria-label={available ? `Add size ${size} to bag` : `Size ${size}, sold out`}
                  aria-describedby={nameId}
                  onClick={() => handleQuickAdd(size)}
                  className={cn(
                    'h-9 min-w-0 cursor-pointer border border-line bg-white px-0.5 text-xs text-brown',
                    'transition-colors duration-(--duration-fast) hover:border-brown hover:bg-brown hover:text-ivory',
                    'disabled:cursor-not-allowed disabled:border-gold-soft disabled:text-brown-soft/70 disabled:line-through disabled:hover:bg-white disabled:hover:text-brown-soft/70',
                    product.sizes.length > 6 && 'text-11',
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className={cn('flex min-w-0 flex-col', sizing.info)}>
        <p className="text-11 leading-none tracking-[0.2em] text-brown-soft uppercase">
          {product.productType}
        </p>
        <h3
          id={nameId}
          className={cn('truncate font-display leading-[1.3] text-brown', sizing.name)}
        >
          {product.title}
        </h3>
        <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} />
        <ColorDots swatches={product.swatches} className="pt-0.5" />
      </div>
    </article>
  );
}
