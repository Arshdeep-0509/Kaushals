'use client';

import * as React from 'react';
import Link from 'next/link';
import { LoaderCircle, X } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { PriceTag } from '@/components/common/price-tag';
import { ProductBadge } from '@/components/common/product-badge';
import { NotifyMe } from '@/components/product/notify-me';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-media-query';
import { ROUTES } from '@/lib/constants';
import { slugify } from '@/lib/listing/facets';
import type { WishlistProduct } from '@/lib/types';
import { cn } from '@/lib/utils';

import type { WishlistView } from './wishlist-view';

type Variant = WishlistProduct['variants'][number];

type WishlistCardProps = {
  product: WishlistProduct;
  view: WishlistView;
  /** Shared lists: no remove, no Move to bag. */
  readOnly?: boolean;
  onRemove?: () => void;
  /** Adds the variant to the bag and drops the card; resolves false when it failed. */
  onMove?: (variant: Variant) => Promise<boolean>;
};

/* ------------------------------------------------------------------ Size chips */

function SizeChips({
  sizes,
  value,
  onChange,
  className,
}: {
  sizes: Variant[];
  value: string | null;
  onChange: (variantId: string) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label="Size" className={cn('grid gap-2', className)}>
      {sizes.map((v) => (
        <button
          key={v.id}
          type="button"
          role="radio"
          aria-checked={v.id === value}
          aria-label={v.available ? v.size : `${v.size}, sold out`}
          disabled={!v.available}
          onClick={() => onChange(v.id)}
          className={cn(
            'h-11 cursor-pointer border text-sm transition-colors duration-(--duration-fast) ease-luxe',
            v.id === value
              ? 'border-brown bg-brown text-ivory'
              : 'border-line bg-white text-brown hover:border-brown',
            'disabled:cursor-not-allowed disabled:text-sold-out disabled:line-through disabled:hover:border-line',
          )}
        >
          {v.size}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------------ Card */

/**
 * A saved piece: 3:4 image (remove X top-right, badges top-left incl. "Back in stock" and
 * "Price drop"), name, price, the saved colour, and a full-width outline "Move to bag"
 * (44px). Without a saved size, Move to bag asks for one first: a popover anchored to the
 * button on md+, a "Select size" bottom sheet on mobile. Sold out: "Notify me" opens the
 * back-in-stock form in the same surfaces.
 */
export function WishlistCard({ product, view, readOnly, onRemove, onMove }: WishlistCardProps) {
  const { card } = product;
  const isMobile = useIsMobile();
  const href = `${ROUTES.product(card.handle)}${view.colour ? `?colour=${slugify(view.colour)}` : ''}`;
  const nameId = React.useId();
  const [chooser, setChooser] = React.useState<'size' | 'notify' | null>(null);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [moving, setMoving] = React.useState(false);

  const move = async (variant: Variant) => {
    if (!onMove || moving) return;
    setMoving(true);
    const ok = await onMove(variant);
    // On success the card leaves; on failure it stays usable.
    if (!ok) setMoving(false);
    else setChooser(null);
  };

  const onAction = (event: React.MouseEvent) => {
    if (view.soldOut) return setChooser('notify');
    if (view.direct) {
      event.preventDefault(); // no popover: straight to the bag
      void move(view.direct);
      return;
    }
    setSelected(null);
    setChooser('size');
  };

  const chosen = view.sizes.find((v) => v.id === selected) ?? null;
  const confirm = (
    <Button
      size="full"
      disabled={!chosen || moving}
      aria-busy={moving || undefined}
      onClick={() => chosen && void move(chosen)}
      className="h-12"
    >
      {moving ? (
        <LoaderCircle
          className="size-[18px] motion-safe:animate-spin"
          strokeWidth={1.4}
          aria-hidden
        />
      ) : null}
      Move to bag
    </Button>
  );
  const notify = view.notifyVariant ? (
    <NotifyMe
      handle={card.handle}
      variantId={view.notifyVariant.id}
      size={view.notifyVariant.size}
      stacked={isMobile}
    />
  ) : null;

  const actionButton = (
    <Button
      variant="outline"
      size="full"
      onClick={onAction}
      aria-busy={moving || undefined}
      aria-describedby={nameId}
      aria-haspopup={view.soldOut || !view.direct ? 'dialog' : undefined}
      // Restate the label style: a font-size class makes tailwind-merge drop it.
      className="mt-auto h-11 px-2 text-[11px] font-medium tracking-[0.16em] uppercase md:text-xs"
    >
      {moving ? (
        <LoaderCircle className="size-4 motion-safe:animate-spin" strokeWidth={1.4} aria-hidden />
      ) : null}
      {view.soldOut ? 'Notify me' : 'Move to bag'}
    </Button>
  );

  return (
    <article className="flex h-full flex-col gap-2.5 md:gap-3" aria-labelledby={nameId}>
      <div className="relative">
        <Link href={href} tabIndex={-1} aria-hidden className="block">
          <ImagePlaceholder
            ratio="3/4"
            image={view.image}
            label={`${view.colour} · 3:4`}
            sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 768px) 30vw, 50vw"
            decorative
          />
        </Link>
        {/* Mobile: tighter badges, so "Back in stock" clears the remove button. */}
        <div className="pointer-events-none absolute top-2 left-2 flex flex-col items-start gap-1.5 md:top-3 md:left-3 max-md:[&>span]:px-1.5 max-md:[&>span]:text-[10px] max-md:[&>span]:tracking-[0.1em]">
          {view.soldOut ? (
            <ProductBadge badge="Sold out" />
          ) : (
            <>
              {view.backInStock ? <Badge variant="success">Back in stock</Badge> : null}
              {view.priceDrop ? <Badge variant="sale">Price drop</Badge> : null}
              {!view.backInStock && !view.priceDrop ? <ProductBadge badge={card.badge} /> : null}
            </>
          )}
        </div>
        {!readOnly && onRemove ? (
          <button
            type="button"
            aria-label="Remove from wishlist"
            aria-describedby={nameId}
            onClick={onRemove}
            className="absolute top-1 right-1 grid size-11 cursor-pointer place-items-center text-brown transition-colors duration-(--duration-fast) hover:text-ink"
          >
            <span className="grid size-8 place-items-center rounded-full bg-ivory/90">
              <X className="size-[18px]" strokeWidth={1.4} aria-hidden />
            </span>
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-1">
        <h3 id={nameId} className="font-display text-base leading-snug text-brown md:text-lg">
          <Link href={href} className="hover:text-ink">
            {card.title}
          </Link>
        </h3>
        <PriceTag price={view.price} compareAtPrice={view.compareAtPrice} size="sm" />
        {view.colour ? <p className="text-[13px] text-brown-soft">{view.colour}</p> : null}
      </div>

      {readOnly ? null : isMobile ? (
        <>
          {actionButton}
          <Sheet open={chooser !== null} onOpenChange={(open) => !open && setChooser(null)}>
            <SheetContent
              side="bottom"
              showCloseButton={false}
              aria-describedby={undefined}
              className="gap-4 bg-ivory px-5 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+24px)]"
            >
              <div className="flex items-center justify-between">
                <SheetTitle className="text-[13px] font-medium tracking-[0.22em] uppercase">
                  {chooser === 'notify' ? 'Notify me' : 'Select size'}
                </SheetTitle>
                <SheetClose className="grid size-11 cursor-pointer place-items-center text-brown">
                  <X className="size-5" strokeWidth={1.4} aria-hidden />
                  <span className="sr-only">Close</span>
                </SheetClose>
              </div>
              <div className="flex gap-3.5">
                <div className="w-16 shrink-0">
                  <ImagePlaceholder
                    ratio="3/4"
                    image={view.image}
                    sizes="64px"
                    label="3:4"
                    decorative
                    className="[&_span]:hidden [&_svg]:hidden"
                  />
                </div>
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="truncate font-display text-[17px] text-brown">{card.title}</p>
                  <PriceTag price={view.price} compareAtPrice={view.compareAtPrice} size="sm" />
                  <p className="text-[13px] text-brown-soft">{view.colour}</p>
                </div>
              </div>
              {chooser === 'notify' ? (
                notify
              ) : (
                <>
                  <SizeChips
                    sizes={view.sizes}
                    value={selected}
                    onChange={setSelected}
                    className="grid-cols-6"
                  />
                  <Link
                    href={ROUTES.page('size-guide')}
                    className="self-start text-[13px] font-medium text-brown underline decoration-gold underline-offset-4"
                  >
                    Size guide
                  </Link>
                  {confirm}
                </>
              )}
            </SheetContent>
          </Sheet>
        </>
      ) : (
        <Popover open={chooser !== null} onOpenChange={(open) => !open && setChooser(null)}>
          <PopoverTrigger asChild>{actionButton}</PopoverTrigger>
          <PopoverContent
            side="top"
            align="center"
            aria-label={
              chooser === 'notify'
                ? `Notify me about ${card.title}`
                : `Choose a size for ${card.title}`
            }
            className="flex w-[280px] flex-col gap-3"
          >
            {chooser === 'notify' ? (
              notify
            ) : (
              <>
                <p className="text-xs font-medium tracking-[0.2em] uppercase">Select size</p>
                <SizeChips
                  sizes={view.sizes}
                  value={selected}
                  onChange={setSelected}
                  className="grid-cols-4"
                />
                {confirm}
              </>
            )}
          </PopoverContent>
        </Popover>
      )}
    </article>
  );
}
