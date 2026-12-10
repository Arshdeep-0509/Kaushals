'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, LazyMotion, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { Heart, Share2, X } from 'lucide-react';

import { getWishlistProducts, getWishlistRecommendations } from '@/app/actions/wishlist';
import { useUI } from '@/components/layout/ui-provider';
import { ProductCard } from '@/components/common/product-card';
import { ProductGrid } from '@/components/common/product-grid';
import { ProductRail } from '@/components/common/product-rail';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { notify } from '@/components/ui/notify';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useIsMobile } from '@/hooks/use-media-query';
import { useMounted } from '@/hooks/use-mounted';
import { ROUTES } from '@/lib/constants';
import type { ProductCardData, WishlistProduct } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { WishlistItem } from '@/lib/wishlist/store';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

import { WishlistCard } from './wishlist-card';
import { WISHLIST_GRID, WishlistGridSkeleton } from './wishlist-skeleton';
import {
  previewOf,
  sortRows,
  viewOf,
  WISHLIST_SORTS,
  type WishlistSort,
  type WishlistView,
} from './wishlist-view';

/** Layout animations (cards closing up after a removal) need domMax; only this page loads it. */
const loadMaxFeatures = () => import('motion/react').then((mod) => mod.domMax);

const NOTICE_KEY = 'kaushals:wishlist-notice-dismissed';

type Row = { item: WishlistItem | null; product: WishlistProduct; view: WishlistView };

/* --------------------------------------------------------------- Product loading */

/**
 * Products for the given handles, fetched once each (getWishlistProducts) after mount.
 * `ready` is false until the store has hydrated and every handle has been fetched once.
 */
function useWishlistProducts(handles: string[]) {
  const mounted = useMounted();
  const [products, setProducts] = React.useState<ReadonlyMap<string, WishlistProduct>>(
    () => new Map(),
  );
  // Handles asked for already (found or not), so a missing product is not fetched again.
  const [requested, setRequested] = React.useState<ReadonlySet<string>>(() => new Set());
  const missing = handles.filter((h) => !requested.has(h));
  const missingKey = missing.join(',');

  React.useEffect(() => {
    if (!mounted || !missingKey) return;
    const wanted = missingKey.split(',');
    let cancelled = false;
    void getWishlistProducts(wanted).then((found) => {
      if (cancelled) return;
      setProducts((prev) => {
        const next = new Map(prev);
        for (const p of found) next.set(p.card.handle, p);
        return next;
      });
      setRequested((prev) => new Set([...prev, ...wanted]));
    });
    return () => {
      cancelled = true;
    };
  }, [mounted, missingKey]);

  return { products, ready: mounted && missing.length === 0 };
}

/** "You May Also Like" for the saved handles; refetched when the set changes. */
function useRecommendations(handles: string[]) {
  const key = [...handles].sort().join(',');
  const [state, setState] = React.useState<{ key: string; cards: ProductCardData[] } | null>(null);
  React.useEffect(() => {
    if (!key) return;
    let cancelled = false;
    void getWishlistRecommendations(key.split(',')).then((cards) => {
      if (!cancelled) setState({ key, cards });
    });
    return () => {
      cancelled = true;
    };
  }, [key]);
  // Keep the last list while the next loads (no jump after a removal).
  return key ? (state?.cards ?? []) : [];
}

/* ----------------------------------------------------------------- Guest notice */

const subscribeNotice = (onChange: () => void) => {
  window.addEventListener('storage', onChange);
  window.addEventListener(NOTICE_KEY, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(NOTICE_KEY, onChange);
  };
};
const readNotice = () => {
  try {
    return window.localStorage.getItem(NOTICE_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * "Sign in to keep your wishlist on every device." Dismissible (remembered on this device).
 * TODO(account): hide when signed in (Prompt 24).
 */
function GuestNotice() {
  const dismissed = React.useSyncExternalStore(subscribeNotice, readNotice, () => false);
  if (dismissed) return null;
  const dismiss = () => {
    try {
      window.localStorage.setItem(NOTICE_KEY, '1');
    } catch {
      // Storage blocked: it hides for this view only.
    }
    window.dispatchEvent(new Event(NOTICE_KEY));
  };
  return (
    <div
      role="note"
      className="mt-5 flex items-center gap-3 bg-sand py-1 pr-1 pl-4 text-sm text-brown md:mt-6"
    >
      <p className="flex-1 py-2">
        Sign in to keep your wishlist on every device.{' '}
        <Link
          href={ROUTES.login}
          className="font-medium underline decoration-gold underline-offset-4 hover:text-ink"
        >
          Sign in
        </Link>
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        className="grid size-11 shrink-0 cursor-pointer place-items-center text-brown"
      >
        <X className="size-[18px]" strokeWidth={1.4} aria-hidden />
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------------- Toolbar */

function SortControl({
  value,
  onChange,
  pill,
}: {
  value: WishlistSort;
  onChange: (value: WishlistSort) => void;
  /** Mobile: a 40px pill. */
  pill?: boolean;
}) {
  const id = React.useId();
  return (
    <div className={cn('flex items-center gap-2.5', pill && 'flex-1')}>
      <label
        id={`${id}-label`}
        htmlFor={id}
        className={cn('text-[13px] whitespace-nowrap text-brown-soft', pill && 'sr-only')}
      >
        Sort by
      </label>
      <Select value={value} onValueChange={(v) => onChange(v as WishlistSort)}>
        <SelectTrigger
          id={id}
          aria-labelledby={`${id}-label ${id}`}
          className={cn(
            'bg-white px-3',
            pill ? 'h-10 w-full rounded-full px-4 text-sm' : 'h-11 min-w-[220px] lg:text-sm',
          )}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {WISHLIST_SORTS.map((option) => (
            <SelectItem key={option.value} value={option.value} className="lg:text-sm">
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

async function shareList(handles: string[]) {
  const url = `${window.location.origin}${ROUTES.wishlist}?items=${handles.join(',')}`;
  try {
    await navigator.clipboard.writeText(url);
    notify('Link copied', { description: 'Anyone with the link can see this list.' });
  } catch {
    notify('Copy this link to share your list', { description: url });
  }
}

/* ------------------------------------------------------------------ Empty state */

function EmptyState({ bestsellers }: { bestsellers: ProductCardData[] }) {
  return (
    <div className="flex flex-col items-center pt-10 text-center md:pt-14">
      <Heart className="size-12 text-gold-deep" strokeWidth={1} aria-hidden />
      <h2 className="mt-4 font-display text-2xl text-brown">Your wishlist is empty</h2>
      <p className="mt-2 text-sm text-brown-soft md:text-[15px]">
        Tap the heart on any piece to save it here.
      </p>
      <Button asChild className="mt-6 h-[50px] px-8">
        <Link href={ROUTES.collection('new-arrivals')}>Explore new arrivals</Link>
      </Button>
      {bestsellers.length ? (
        <section aria-labelledby="wishlist-bestsellers" className="mt-14 w-full text-left md:mt-16">
          <h2
            id="wishlist-bestsellers"
            className="mb-5 font-display text-2xl text-brown md:mb-6 md:text-center md:text-[28px]"
          >
            Bestsellers
          </h2>
          <ProductGrid
            className="max-md:-mx-2"
            itemClassName={(i) => (i === 3 ? 'md:max-lg:hidden' : undefined)}
          >
            {bestsellers.slice(0, 4).map((product) => (
              <ProductCard
                key={product.handle}
                product={product}
                variant="responsive"
                showQuickAdd={false}
                sizes="(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 50vw"
              />
            ))}
          </ProductGrid>
        </section>
      ) : null}
    </div>
  );
}

/* ----------------------------------------------------------------- Recommendations */

function Recommendations({ cards }: { cards: ProductCardData[] }) {
  if (!cards.length) return null;
  const card = (product: ProductCardData) => (
    <ProductCard
      key={product.handle}
      product={product}
      variant="responsive"
      showQuickAdd={false}
      sizes="(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 44vw"
    />
  );
  return (
    <section aria-labelledby="wishlist-recommendations" className="mt-14 md:mt-20 lg:mt-24">
      <h2
        id="wishlist-recommendations"
        className="container-site mb-5 font-display text-2xl text-brown md:mb-8 md:text-center md:text-[30px]"
      >
        You May Also Like
      </h2>
      <div className="container-site hidden md:block">
        <ProductGrid itemClassName={(i) => (i >= 6 ? 'md:max-lg:hidden' : undefined)}>
          {cards.map(card)}
        </ProductGrid>
      </div>
      <ProductRail
        label="You may also like"
        itemBasis={{ base: '44%' }}
        arrows={false}
        className="md:hidden"
      >
        {cards.map(card)}
      </ProductRail>
    </section>
  );
}

/* ------------------------------------------------------------------------ Page */

type WishlistPageProps = {
  /** Bestsellers for the empty state (server-rendered data). */
  bestsellers: ProductCardData[];
  /** A shared list (?items=): read-only, with "Add all to my wishlist". */
  shared: string[] | null;
};

/**
 * /wishlist. The list lives in localStorage, so everything below the title renders after
 * mount: a skeleton until the store has hydrated and the products have loaded, then the
 * grid (staggered in on first load; cards close up with a layout animation on removal).
 */
export function WishlistPage({ bestsellers, shared }: WishlistPageProps) {
  const wishlist = useWishlist();
  const ui = useUI();
  const router = useRouter();
  const isMobile = useIsMobile();
  const reduce = useReducedMotion() ?? false;
  const [sort, setSort] = React.useState<WishlistSort>('recent');
  const [bulkOpen, setBulkOpen] = React.useState(false);
  const regionRef = React.useRef<HTMLElement>(null);

  const readOnly = shared !== null;
  const handles = shared ?? wishlist.items.map((i) => i.handle);
  const { products, ready } = useWishlistProducts(handles);
  const recommendations = useRecommendations(readOnly ? [] : handles);

  const rows: Row[] = sortRows(
    (shared
      ? shared.map((handle) => ({ handle, item: null }))
      : wishlist.items.map((item) => ({ handle: item.handle, item }))
    ).flatMap(({ handle, item }) => {
      const product = products.get(handle);
      return product ? [{ item, product, view: viewOf(item, product) }] : [];
    }),
    sort,
  );

  // Cards present on the first ready render stagger in; later ones (Undo) just fade.
  const [firstBatch, setFirstBatch] = React.useState<ReadonlySet<string> | null>(null);
  if (ready && firstBatch === null) setFirstBatch(new Set(rows.map((r) => r.product.card.handle)));

  const count = rows.length;
  const countLabel = `${count} ${count === 1 ? 'piece' : 'pieces'}`;

  const remove = (handle: string) => {
    const removed = wishlist.remove(handle);
    regionRef.current?.focus();
    if (removed) {
      notify('Removed from wishlist', {
        action: { label: 'Undo', onClick: () => wishlist.restore(removed) },
      });
    }
  };

  const openBag = () => {
    if (!isMobile) ui.openOverlay('cart');
  };

  const move = async (product: WishlistProduct, variant: WishlistProduct['variants'][number]) => {
    const ok = await wishlist.moveToBag(
      product.card.handle,
      variant.id,
      previewOf(product, variant),
    );
    if (!ok) {
      notify('Could not add to bag', { description: 'Please try again.' });
      return false;
    }
    regionRef.current?.focus();
    notify('Moved to bag', {
      description: `${product.card.title} · ${variant.colour} · ${variant.size}`,
      action: { label: 'View bag', onClick: () => router.push(ROUTES.cart) },
    });
    openBag();
    return true;
  };

  // Bulk: every card with a saved, available size moves; the rest need a size.
  const movable = rows.filter((r) => r.view.direct);
  const needSize = rows.filter((r) => !r.view.direct && !r.view.soldOut);
  const moveAll = async () => {
    setBulkOpen(false);
    let moved = 0;
    for (const row of movable) {
      const ok = await wishlist.moveToBag(
        row.product.card.handle,
        row.view.direct!.id,
        previewOf(row.product, row.view.direct!),
      );
      if (ok) moved += 1;
    }
    if (moved) {
      notify(`Moved ${moved} ${moved === 1 ? 'piece' : 'pieces'} to bag`, {
        action: { label: 'View bag', onClick: () => router.push(ROUTES.cart) },
      });
      openBag();
    }
  };

  const addAll = () => {
    const toAdd = rows.filter((r) => !wishlist.has(r.product.card.handle));
    for (const row of [...toAdd].reverse()) {
      wishlist.add(row.product.card.handle, {
        colour: row.view.colour,
        price: row.view.price.amount,
        available: !row.view.soldOut,
      });
    }
    notify(
      toAdd.length
        ? `Added ${toAdd.length} ${toAdd.length === 1 ? 'piece' : 'pieces'} to your wishlist`
        : 'All of these are in your wishlist already',
      { action: { label: 'View', onClick: () => router.push(ROUTES.wishlist) } },
    );
  };

  const showToolbar = ready && count > 0 && !readOnly;

  return (
    <div className="pb-16 md:pb-20 lg:pb-24">
      <div className="container-site pt-6 md:pt-8 lg:pt-10">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-8">
          <div className="flex flex-col gap-1.5 md:gap-2">
            <p className="text-eyebrow text-brown-soft">
              {readOnly ? 'Shared with you' : 'Saved for later'}
            </p>
            <h1 className="text-h1">
              {readOnly ? 'Shared wishlist' : 'Wishlist'}{' '}
              {ready && count > 0 ? (
                <span className="font-sans text-[15px] text-brown-soft">({countLabel})</span>
              ) : null}
            </h1>
          </div>
          {readOnly ? (
            ready && count > 0 ? (
              <Button onClick={addAll} className="h-12 px-7 max-md:w-full">
                <Heart className="size-[18px]" strokeWidth={1.4} aria-hidden />
                Add all to my wishlist
              </Button>
            ) : null
          ) : showToolbar ? (
            <div className="flex items-center gap-2.5 md:gap-4">
              <SortControl value={sort} onChange={setSort} pill={isMobile} />
              <Button
                variant="outline"
                onClick={() => void shareList(wishlist.items.map((i) => i.handle))}
                className={cn(
                  'gap-2',
                  isMobile
                    ? 'h-10 flex-1 rounded-full text-[11px] font-medium tracking-[0.16em] uppercase'
                    : 'h-11 px-5',
                )}
              >
                <Share2 className="size-4" strokeWidth={1.4} aria-hidden />
                Share list
              </Button>
            </div>
          ) : null}
        </div>

        {readOnly ? (
          <p className="mt-4 text-sm text-brown-soft">
            A read-only list someone shared with you.{' '}
            <Link
              href={ROUTES.wishlist}
              className="text-brown underline decoration-gold underline-offset-4"
            >
              View my wishlist
            </Link>
          </p>
        ) : (
          <GuestNotice />
        )}

        {!ready ? (
          <WishlistGridSkeleton />
        ) : count === 0 ? (
          readOnly ? (
            <p className="mt-10 text-center text-sm text-brown-soft">
              These pieces are no longer available.
            </p>
          ) : (
            <EmptyState bestsellers={bestsellers} />
          )
        ) : (
          <section
            ref={regionRef}
            tabIndex={-1}
            aria-label="Saved pieces"
            className="mt-6 outline-none md:mt-8"
          >
            {!readOnly && movable.length > 0 ? (
              <div className="mb-5 hidden justify-end md:flex">
                <button
                  type="button"
                  onClick={() => setBulkOpen(true)}
                  aria-haspopup="dialog"
                  className="min-h-11 cursor-pointer text-xs font-medium tracking-[0.16em] text-brown uppercase underline decoration-gold underline-offset-4 hover:text-ink"
                >
                  Move all available to bag
                </button>
              </div>
            ) : null}
            <LazyMotion features={loadMaxFeatures}>
              <ul className={WISHLIST_GRID}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {rows.map((row, index) => {
                    const handle = row.product.card.handle;
                    const staggered = firstBatch?.has(handle) ?? false;
                    return (
                      <m.li
                        key={handle}
                        layout={!reduce}
                        initial={{ opacity: 0, y: reduce ? 0 : 16 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          transition: {
                            duration: reduce ? 0.01 : 0.6,
                            ease: [0.22, 1, 0.36, 1],
                            delay: staggered && !reduce ? Math.min(index * 0.06, 0.6) : 0,
                          },
                        }}
                        exit={{
                          opacity: 0,
                          scale: reduce ? 1 : 0.96,
                          transition: { duration: reduce ? 0.01 : 0.3, ease: [0.22, 1, 0.36, 1] },
                        }}
                        transition={{ layout: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } }}
                        className="min-w-0"
                      >
                        <WishlistCard
                          product={row.product}
                          view={row.view}
                          readOnly={readOnly}
                          onRemove={() => remove(handle)}
                          onMove={(variant) => move(row.product, variant)}
                        />
                      </m.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            </LazyMotion>
          </section>
        )}
      </div>

      {!readOnly && ready && count > 0 ? <Recommendations cards={recommendations} /> : null}

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="max-w-[480px]">
          <DialogTitle className="font-display text-2xl font-normal text-brown">
            Move {movable.length} {movable.length === 1 ? 'piece' : 'pieces'} to your bag?
          </DialogTitle>
          <DialogDescription className="text-sm text-brown-soft">
            Pieces saved with a size go straight to your bag.
          </DialogDescription>
          {needSize.length ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-brown">These need a size and stay in your wishlist:</p>
              <ul className="flex flex-col gap-1 text-sm text-brown-soft">
                {needSize.map((r) => (
                  <li key={r.product.card.handle}>
                    {r.product.card.title} · {r.view.colour}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
            <DialogClose asChild>
              <Button variant="outline" className="h-12 px-6">
                Cancel
              </Button>
            </DialogClose>
            <Button onClick={() => void moveAll()} className="h-12 px-6">
              Move {movable.length} to bag
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
