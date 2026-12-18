'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, LazyMotion, useIsPresent, useReducedMotion } from 'motion/react';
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
import { loginHref } from '@/lib/auth/next-path';
import { ROUTES } from '@/lib/constants';
import type { ProductCardData, WishlistProduct } from '@/lib/types';
import { cn } from '@/lib/utils';
import type { WishlistItem } from '@/lib/wishlist/store';
import { useWishlist } from '@/lib/wishlist/wishlist-provider';

import { WishlistCard } from './wishlist-card';
import { WISHLIST_GRID, WishlistGridSkeleton } from './wishlist-skeleton';
import { blockedOffline } from '@/lib/online';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { toast } from '@/lib/toast';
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

const EASE = [0.22, 1, 0.36, 1] as const;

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
 * "Sign in to keep your wishlist on every device." Guests only; dismissible (remembered on
 * this device).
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
          href={loginHref(ROUTES.wishlist)}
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

export function EmptyState({ bestsellers }: { bestsellers: ProductCardData[] }) {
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

/** Matches --duration-base: a leaving card collapses and fades. */
const LEAVE_MS = 300;

/**
 * Collapses a leaving card's height. Plain CSS, because popLayout pins the list item's own
 * size, and a nested motion exit can stall and leave the card behind.
 */
function Collapse({ children }: { children: React.ReactNode }) {
  const present = useIsPresent();
  return (
    <div
      className={cn(
        'transition-[height] duration-(--duration-base) ease-luxe motion-reduce:transition-none',
        present ? 'h-full' : 'h-0 overflow-hidden',
      )}
    >
      {children}
    </div>
  );
}

type WishlistPageProps = {
  /** Bestsellers for the empty state (server-rendered data). */
  bestsellers: ProductCardData[];
  /** A shared list (?items=): read-only, with "Add all to my wishlist". */
  shared: string[] | null;
  /** From the server, so the guest notice never flashes for signed-in shoppers. */
  signedIn: boolean;
};

/**
 * /wishlist. The list lives in localStorage, so everything below the title renders after
 * mount: a skeleton until the store has hydrated and the products have loaded, then the
 * grid (staggered in on first load; cards close up with a layout animation on removal).
 */
const toolbarLink =
  'min-h-11 cursor-pointer text-xs font-medium tracking-[0.16em] text-brown uppercase underline decoration-gold underline-offset-4 hover:text-ink';

export function WishlistPage({ bestsellers, shared, signedIn }: WishlistPageProps) {
  const wishlist = useWishlist();
  const ui = useUI();
  const router = useRouter();
  const isMobile = useIsMobile();
  const reduce = useReducedMotion() ?? false;
  const [sort, setSort] = React.useState<WishlistSort>('recent');
  const [bulkOpen, setBulkOpen] = React.useState(false);
  const [clearOpen, setClearOpen] = React.useState(false);
  const regionRef = React.useRef<HTMLDivElement>(null);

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

  // Keep the grid mounted until the last card has finished leaving, then show the empty state.
  const [gridShown, setGridShown] = React.useState(false);
  if (ready && count > 0 && !gridShown) setGridShown(true);
  React.useEffect(() => {
    if (count > 0 || !gridShown) return;
    const timer = window.setTimeout(() => setGridShown(false), reduce ? 0 : LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [count, gridShown, reduce]);

  /** The focused button leaves with its card: keep focus on the page, without scrolling. */
  const focusRegion = () => regionRef.current?.focus({ preventScroll: true });

  const countLabel = `${count} ${count === 1 ? 'piece' : 'pieces'}`;

  const remove = (handle: string) => {
    if (blockedOffline('wishlist')) return;
    const removed = wishlist.remove(handle);
    focusRegion();
    // Undo brings it back at once, without its first-load stagger delay.
    setFirstBatch((batch) => new Set([...(batch ?? [])].filter((h) => h !== handle)));
    if (removed) {
      toast.removedWithUndo('Removed from wishlist', () => wishlist.restore(removed));
    }
  };

  const openBag = () => {
    if (!isMobile) ui.openOverlay('cart');
  };

  const move = async (product: WishlistProduct, variant: WishlistProduct['variants'][number]) => {
    if (blockedOffline('bag')) return false;
    const ok = await wishlist.moveToBag(
      product.card.handle,
      variant.id,
      previewOf(product, variant),
    );
    if (!ok) {
      notify('Could not add to bag', { description: 'Please try again.' });
      return false;
    }
    focusRegion();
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
    if (blockedOffline('bag')) return;
    let moved = 0;
    for (const row of movable) {
      const ok = await wishlist.moveToBag(
        row.product.card.handle,
        row.view.direct!.id,
        previewOf(row.product, row.view.direct!),
      );
      if (ok) moved += 1;
    }
    focusRegion();
    if (moved < movable.length) {
      notify('Some pieces could not be moved', { description: 'They are still in your wishlist.' });
    }
    if (moved) {
      notify(`Moved ${moved} ${moved === 1 ? 'piece' : 'pieces'} to bag`, {
        action: { label: 'View bag', onClick: () => router.push(ROUTES.cart) },
      });
      openBag();
    }
  };

  const clearAll = () => {
    setClearOpen(false);
    if (blockedOffline('wishlist')) return;
    const cleared = [...wishlist.items];
    wishlist.clear();
    toast.removedWithUndo('Wishlist cleared', () =>
      [...cleared].reverse().forEach((item) => wishlist.restore(item)),
    );
  };

  const addAll = () => {
    if (blockedOffline('wishlist')) return;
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
    <div ref={regionRef} tabIndex={-1} className="pb-16 outline-none md:pb-20 lg:pb-24">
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
                    ? // 40px pill; the pseudo-element keeps the tap target at 44px.
                      'relative h-10 min-h-10 flex-1 rounded-full text-[11px] font-medium tracking-[0.16em] uppercase after:absolute after:inset-x-0 after:-inset-y-0.5'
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
        ) : signedIn ? null : (
          <GuestNotice />
        )}

        {!ready ? (
          <WishlistGridSkeleton />
        ) : count === 0 && !gridShown ? (
          readOnly ? (
            <p className="mt-10 text-center text-sm text-brown-soft">
              These pieces are no longer available.
            </p>
          ) : (
            <EmptyState bestsellers={bestsellers} />
          )
        ) : (
          <section aria-labelledby="wishlist-pieces" className="relative mt-6 md:mt-8">
            {/* Card titles are h3. */}
            <h2 id="wishlist-pieces" className="sr-only">
              Saved pieces
            </h2>
            {!readOnly ? (
              <div className="mb-3 flex justify-end gap-6 md:mb-5">
                <button
                  type="button"
                  onClick={() => setClearOpen(true)}
                  aria-haspopup="dialog"
                  className={toolbarLink}
                >
                  Clear wishlist
                </button>
                {movable.length + needSize.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setBulkOpen(true)}
                    aria-haspopup="dialog"
                    className={cn(toolbarLink, 'hidden md:inline')}
                  >
                    Move all available to bag
                  </button>
                ) : null}
              </div>
            ) : null}
            <LazyMotion features={loadMaxFeatures}>
              <ul className={cn(WISHLIST_GRID, 'relative')}>
                {/* popLayout: the others close up while the leaving card collapses and fades. */}
                <AnimatePresence mode="popLayout">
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
                            ease: EASE,
                            delay: staggered && !reduce ? Math.min(index * 0.06, 0.6) : 0,
                          },
                        }}
                        exit={{
                          opacity: 0,
                          transition: { duration: reduce ? 0.01 : LEAVE_MS / 1000, ease: EASE },
                        }}
                        transition={{ layout: { duration: 0.3, ease: EASE } }}
                        className="min-w-0"
                      >
                        <Collapse>
                          <WishlistCard
                            product={row.product}
                            view={row.view}
                            readOnly={readOnly}
                            onRemove={() => remove(handle)}
                            onMove={(variant) => move(row.product, variant)}
                          />
                        </Collapse>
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

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        title="Clear your wishlist?"
        description={`All ${countLabel} will be removed. You can undo this straight after.`}
        cancelLabel="Keep them"
        confirmLabel="Clear wishlist"
        onConfirm={clearAll}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          focusRegion();
        }}
      />

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="max-w-[480px]">
          <DialogTitle className="font-display text-2xl font-normal text-brown">
            {movable.length
              ? `Move ${movable.length} ${movable.length === 1 ? 'piece' : 'pieces'} to your bag?`
              : 'Choose a size first'}
          </DialogTitle>
          <DialogDescription className="text-sm text-brown-soft">
            {movable.length
              ? 'Pieces saved with a size go straight to your bag.'
              : 'Use Move to bag on each piece to pick its size.'}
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
                {movable.length ? 'Cancel' : 'Close'}
              </Button>
            </DialogClose>
            {movable.length ? (
              <Button onClick={() => void moveAll()} className="h-12 px-6">
                Move {movable.length} to bag
              </Button>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
