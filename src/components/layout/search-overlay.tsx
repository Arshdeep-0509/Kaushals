'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Search, X } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { PriceTag } from '@/components/common/price-tag';
import { SkeletonCard } from '@/components/common/skeletons';
import { Wordmark } from '@/components/common/wordmark';
import {
  SearchNoResults,
  searchPill,
  searchSectionHeading,
} from '@/components/search/search-no-results';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useIsMobile } from '@/hooks/use-media-query';
import { predictiveSearchAction, type PredictiveResponse } from '@/app/actions/search';
import {
  MEGA_MENU,
  POPULAR_SEARCHES,
  ROUTES,
  SEARCH_MIN_CHARS,
  TRENDING_SEARCHES,
} from '@/lib/constants';
import { highlightSegments } from '@/lib/search/engine';
import type { ProductCardData } from '@/lib/types';
import { cn } from '@/lib/utils';

import { addRecentSearch, clearRecentSearches, useRecentSearches } from './recent-searches';
import { useUI } from './ui-provider';
import { track } from '@/lib/analytics';

const DEBOUNCE_MS = 250;
const CATEGORY_LINKS = MEGA_MENU.columns[0]?.links.filter((l) => l.href !== ROUTES.shop) ?? [];

/* ------------------------------------------------------------------ Live search */

/**
 * Predictive search for the typed query: 250ms debounce, at least SEARCH_MIN_CHARS, and only
 * the latest request counts (each new keystroke aborts the one before; a server action
 * cannot be cancelled on the wire, so an aborted response is simply dropped). The last
 * response stays until the next one arrives, so the panel never blanks or jumps.
 */
function useLiveSearch(query: string) {
  const q = query.trim();
  const ready = q.length >= SEARCH_MIN_CHARS;
  const [response, setResponse] = React.useState<PredictiveResponse | null>(null);

  React.useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      predictiveSearchAction(q)
        .then((result) => {
          if (!controller.signal.aborted) setResponse(result);
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          if (process.env.NODE_ENV === 'development') {
            console.error('[search] predictiveSearchAction failed', error);
          }
          setResponse({
            query: q,
            suggestions: [],
            collections: [],
            products: [],
            total: 0,
            popular: [],
          });
        });
    }, DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q, ready]);

  return {
    q,
    ready,
    /** The latest response, possibly for an earlier query (kept while the next loads). */
    response: ready ? response : null,
    loading: ready && response?.query !== q,
  };
}

type LiveSearch = ReturnType<typeof useLiveSearch>;

/* ------------------------------------------------------------- Combobox options */

type Option =
  | { kind: 'suggestion'; id: string; text: string }
  | { kind: 'collection'; id: string; title: string; href: string }
  | { kind: 'product'; id: string; product: ProductCardData; href: string };

/** Suggestions, collections, then products: the order Up/Down moves through. */
function optionsFor(response: PredictiveResponse | null): Option[] {
  if (!response || response.total === 0) return [];
  return [
    ...response.suggestions.map((text, i): Option => ({
      kind: 'suggestion',
      id: `search-suggestion-${i}`,
      text,
    })),
    ...response.collections.map((c, i): Option => ({
      kind: 'collection',
      id: `search-collection-${i}`,
      ...c,
    })),
    ...response.products.map((product, i): Option => ({
      kind: 'product',
      id: `search-product-${i}`,
      product,
      href: ROUTES.product(product.handle),
    })),
  ];
}

const LISTBOX = {
  suggestions: 'search-suggestions',
  collections: 'search-collections',
  products: 'search-products',
} as const;

function Highlight({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlightSegments(text, query).map((segment, i) =>
        segment.match ? (
          <strong key={i} className="font-medium">
            {segment.text}
          </strong>
        ) : (
          <React.Fragment key={i}>{segment.text}</React.Fragment>
        ),
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Sub-views */

type ViewProps = {
  search: LiveSearch;
  options: Option[];
  activeId: string | null;
  onActivate: (id: string | null) => void;
  onChoose: (option: Option) => void;
  onSearch: (term: string) => void;
};

/** An option row/card: mouse hover highlights it, click chooses it (keyboard: the input). */
function optionProps(option: Option, { activeId, onActivate, onChoose }: ViewProps) {
  const active = option.id === activeId;
  return {
    id: option.id,
    role: 'option' as const,
    'aria-selected': active,
    'data-active': active || undefined,
    onMouseEnter: () => onActivate(option.id),
    onMouseDown: (event: React.MouseEvent) => event.preventDefault(), // keep input focus
    onClick: () => onChoose(option),
  };
}

function ProductOption({
  option,
  view,
  className,
}: {
  option: Option & { kind: 'product' };
  view: ViewProps;
  className?: string;
}) {
  const { product } = option;
  return (
    <li
      {...optionProps(option, view)}
      className={cn(
        'group flex min-w-0 cursor-pointer flex-col gap-2 outline-offset-4 data-active:outline data-active:outline-1 data-active:outline-brown',
        className,
      )}
    >
      <ImagePlaceholder
        ratio="3/4"
        image={product.images[0]}
        label="Image · 3:4"
        sizes="(min-width: 1024px) 18vw, (min-width: 768px) 28vw, 50vw"
        decorative
      />
      <span className="truncate text-sm text-brown group-data-active:underline md:text-15">
        {product.title}
      </span>
      <PriceTag price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
    </li>
  );
}

/** Product results: 4 columns on desktop (4 shown), 3 on tablet (6), 2 on mobile (4). */
function ProductOptions({ view }: { view: ViewProps }) {
  const products = view.options.filter((o) => o.kind === 'product');
  return (
    <ul
      id={LISTBOX.products}
      role="listbox"
      aria-label="Products"
      className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-5 lg:grid-cols-4"
    >
      {products.map((option, i) => (
        <ProductOption
          key={option.id}
          option={option}
          view={view}
          className={cn(i >= 4 && 'max-md:hidden lg:hidden')}
        />
      ))}
    </ul>
  );
}

function SkeletonRows({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3', className)} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={cn('h-4', i % 2 ? 'w-32' : 'w-44')} />
      ))}
    </div>
  );
}

function ProductSkeletons() {
  return (
    <div
      className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-5 lg:grid-cols-4"
      aria-hidden
    >
      {Array.from({ length: 4 }, (_, i) => (
        <SkeletonCard
          key={i}
          className={cn(i >= 2 && 'max-md:hidden', i === 3 && 'md:max-lg:hidden')}
        />
      ))}
    </div>
  );
}

function RecentSearches({
  onSearch,
  rounded,
}: {
  onSearch: (t: string) => void;
  rounded?: boolean;
}) {
  const recent = useRecentSearches();
  if (!recent.length) return null;
  return (
    <section aria-labelledby="search-recent" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="search-recent" className={searchSectionHeading}>
          Recent searches
        </h2>
        <button
          type="button"
          onClick={clearRecentSearches}
          className="min-h-11 cursor-pointer text-xs tracking-[0.14em] text-brown-soft uppercase underline underline-offset-4"
        >
          Clear
        </button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {recent.map((term) => (
          <li key={term}>
            <button
              type="button"
              className={cn(searchPill, 'cursor-pointer', !rounded && 'rounded-none')}
              onClick={() => onSearch(term)}
            >
              {term}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TermPills({
  id,
  heading,
  terms,
  onSearch,
  rounded,
}: {
  id: string;
  heading: React.ReactNode;
  terms: string[];
  onSearch: (t: string) => void;
  rounded?: boolean;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className={searchSectionHeading}>
        {heading}
      </h2>
      <ul className="flex flex-wrap gap-2">
        {terms.map((term) => (
          <li key={term}>
            <button
              type="button"
              className={cn(searchPill, 'cursor-pointer', !rounded && 'rounded-none')}
              onClick={() => onSearch(term)}
            >
              {term}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CategoryTiles({ compact }: { compact?: boolean }) {
  return (
    <section aria-labelledby="search-categories" className="flex flex-col gap-3 md:gap-5">
      <h2 id="search-categories" className={searchSectionHeading}>
        Shop by category
      </h2>
      <ul className={cn('grid grid-cols-3', compact ? 'gap-2.5' : 'gap-5')}>
        {CATEGORY_LINKS.map((c) => (
          <li key={c.href}>
            <Link
              href={c.href}
              className={cn('flex flex-col text-brown', compact ? 'gap-2 text-center' : 'gap-3')}
            >
              <ImagePlaceholder
                ratio={compact ? '3/4' : '4/5'}
                label={compact ? '3:4' : `${c.label} · 4:5`}
                decorative
              />
              <span className={cn('font-display', compact ? 'text-base' : 'text-lg')}>
                {c.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** md+: two columns. Left: suggestions / collections / popular, or recent + trending. */
function DesktopBody(view: ViewProps) {
  const { search, options, onSearch } = view;
  const { q, ready, loading, response } = search;
  const suggestions = options.filter((o) => o.kind === 'suggestion');
  const collections = options.filter((o) => o.kind === 'collection');
  const firstLoad = loading && !response;

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-wrap gap-10 lg:gap-12">
      <div className="flex flex-[1_1_220px] flex-col gap-7">
        {!ready ? (
          <>
            <RecentSearches onSearch={onSearch} />
            <TermPills
              id="search-trending"
              heading="Trending"
              terms={TRENDING_SEARCHES}
              onSearch={onSearch}
            />
          </>
        ) : (
          <>
            {firstLoad ? <SkeletonRows count={3} /> : null}
            {suggestions.length ? (
              <section aria-labelledby="search-suggestions-heading" className="flex flex-col gap-3">
                <h2 id="search-suggestions-heading" className={searchSectionHeading}>
                  Suggestions
                </h2>
                <ul
                  id={LISTBOX.suggestions}
                  role="listbox"
                  aria-labelledby="search-suggestions-heading"
                  className="flex flex-col"
                >
                  {suggestions.map((option) => (
                    <li
                      key={option.id}
                      {...optionProps(option, view)}
                      className="cursor-pointer self-start py-1.5 text-15 text-brown data-active:underline data-active:underline-offset-4"
                    >
                      <Highlight text={option.text} query={q} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {collections.length ? (
              <section aria-labelledby="search-collections-heading" className="flex flex-col gap-3">
                <h2 id="search-collections-heading" className={searchSectionHeading}>
                  Collections
                </h2>
                <ul
                  id={LISTBOX.collections}
                  role="listbox"
                  aria-labelledby="search-collections-heading"
                  className="flex flex-col"
                >
                  {collections.map((option) => (
                    <li
                      key={option.id}
                      {...optionProps(option, view)}
                      className="cursor-pointer self-start py-1.5 text-15 text-brown data-active:underline data-active:underline-offset-4"
                    >
                      {option.title}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <TermPills
              id="search-popular-terms"
              heading={
                <>
                  <span className="lg:hidden">Trending</span>
                  <span className="max-lg:hidden">Popular searches</span>
                </>
              }
              terms={POPULAR_SEARCHES}
              onSearch={onSearch}
            />
          </>
        )}
      </div>

      <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5" aria-busy={loading}>
        {!ready ? (
          <CategoryTiles />
        ) : firstLoad ? (
          <>
            <h2 className={searchSectionHeading}>Products</h2>
            <ProductSkeletons />
          </>
        ) : response && response.total > 0 ? (
          <>
            <h2 className={searchSectionHeading}>
              Products <span className="tracking-normal normal-case">({response.total})</span>
            </h2>
            <ProductOptions view={view} />
            <Button className="mt-2 self-start" onClick={() => onSearch(q)}>
              View all results for &ldquo;{q}&rdquo;
            </Button>
          </>
        ) : response ? (
          <SearchNoResults query={response.query} popular={response.popular} />
        ) : null}
      </div>
    </div>
  );
}

/** < md: stacked. Rows for suggestions and collections, then 2-column products. */
function MobileBody(view: ViewProps) {
  const { search, options, onSearch } = view;
  const { q, ready, loading, response } = search;

  if (!ready) {
    return (
      <div className="flex flex-col gap-7 px-5 py-6">
        <RecentSearches onSearch={onSearch} rounded />
        <TermPills
          id="search-trending"
          heading="Trending"
          terms={TRENDING_SEARCHES}
          onSearch={onSearch}
          rounded
        />
        <CategoryTiles compact />
      </div>
    );
  }

  const suggestions = options.filter((o) => o.kind === 'suggestion');
  const collections = options.filter((o) => o.kind === 'collection');
  const row =
    'flex min-h-13 cursor-pointer items-center gap-3.5 border-b border-sand px-5 text-15 text-brown data-active:bg-sand';

  return (
    <div className="flex flex-col" aria-busy={loading}>
      {loading && !response ? (
        <SkeletonRows count={3} className="border-b border-sand px-5 py-5" />
      ) : null}
      {suggestions.length ? (
        <ul id={LISTBOX.suggestions} role="listbox" aria-label="Suggestions">
          {suggestions.map((option) => (
            <li key={option.id} {...optionProps(option, view)} className={row}>
              <Search
                className="size-[18px] shrink-0 text-brown-soft"
                strokeWidth={1.4}
                aria-hidden
              />
              <span>
                <Highlight text={option.text} query={q} />
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {collections.length ? (
        <ul id={LISTBOX.collections} role="listbox" aria-label="Collections">
          {collections.map((option) => (
            <li key={option.id} {...optionProps(option, view)} className={row}>
              <Search
                className="size-[18px] shrink-0 text-brown-soft"
                strokeWidth={1.4}
                aria-hidden
              />
              <span>
                in <strong className="font-medium">{option.title}</strong> collection
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-col gap-3.5 px-5 py-6">
        {loading && !response ? (
          <ProductSkeletons />
        ) : response && response.total > 0 ? (
          <>
            <h2 className={searchSectionHeading}>Products</h2>
            <ProductOptions view={view} />
            <Button size="full" className="mt-1.5" onClick={() => onSearch(q)}>
              See all {response.total} {response.total === 1 ? 'result' : 'results'}
            </Button>
          </>
        ) : response ? (
          <SearchNoResults query={response.query} popular={response.popular} />
        ) : null}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- Overlay */

/**
 * Site search. Opened from the header, tab bar, mobile menu or Cmd/Ctrl+K (UIProvider).
 * md+: top panel (Dialog). Mobile: full-screen Sheet.
 *
 * The input is a combobox (ARIA 1.2): Up/Down move through suggestions, collections and
 * products via aria-activedescendant while focus stays in the input; Enter opens the
 * highlighted option or searches for the text; Esc closes.
 */
export function SearchOverlay() {
  const ui = useUI();
  const router = useRouter();
  const isMobile = useIsMobile();
  const open = ui.isOpen('search');
  const [query, setQuery] = React.useState('');
  const search = useLiveSearch(query);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const { closeOverlay, setOverlay } = ui;

  // Options follow what is shown (the last response), so keyboard and screen match.
  const options = React.useMemo(() => optionsFor(search.response), [search.response]);
  const [active, setActive] = React.useState<{ id: string; for: Option[] } | null>(null);
  const activeId = active && active.for === options ? active.id : null;
  const setActiveId = (id: string | null) => setActive(id ? { id, for: options } : null);

  // Scroll the highlighted option into view when moving with the keyboard.
  React.useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const goToResults = (term: string) => {
    const t = term.trim();
    if (!t) return;
    addRecentSearch(t);
    track('search', { search_term: t });
    setQuery(t);
    closeOverlay('search');
    router.push(ROUTES.searchFor(t));
  };

  const choose = (option: Option) => {
    if (option.kind === 'suggestion') return goToResults(option.text);
    closeOverlay('search');
    router.push(option.href);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!options.length) return;
      event.preventDefault();
      const index = options.findIndex((o) => o.id === activeId);
      const next =
        event.key === 'ArrowDown'
          ? (index + 1) % options.length
          : index <= 0
            ? -1 // back to the input
            : index - 1;
      setActiveId(next === -1 ? null : options[next]!.id);
    } else if (event.key === 'Enter') {
      const option = options.find((o) => o.id === activeId);
      if (option) {
        event.preventDefault();
        choose(option);
      }
      // Otherwise the form submits the text.
    } else if (event.key === 'Home' || event.key === 'End') {
      setActiveId(null); // caret keys belong to the input
    }
  };

  const onOpenChange = (next: boolean) => setOverlay('search', next);
  const focusInput = (event: Event) => {
    event.preventDefault();
    inputRef.current?.focus();
  };

  const listboxes = [
    options.some((o) => o.kind === 'suggestion') && LISTBOX.suggestions,
    options.some((o) => o.kind === 'collection') && LISTBOX.collections,
    options.some((o) => o.kind === 'product') && LISTBOX.products,
  ].filter(Boolean);

  const view: ViewProps = {
    search,
    options,
    activeId,
    onActivate: setActiveId,
    onChoose: choose,
    onSearch: goToResults,
  };

  const form = (variant: 'desktop' | 'mobile') => (
    <form
      role="search"
      className={cn('flex min-w-0 flex-1 items-center', variant === 'desktop' ? 'gap-4' : 'gap-1')}
      onSubmit={(event) => {
        event.preventDefault();
        goToResults(query);
      }}
    >
      {variant === 'desktop' ? (
        <Search className="size-6 shrink-0 text-brown" strokeWidth={1.4} aria-hidden />
      ) : null}
      <label htmlFor={`search-${variant}`} className="sr-only">
        Search products
      </label>
      <input
        ref={inputRef}
        id={`search-${variant}`}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={listboxes.length > 0}
        aria-controls={listboxes.length ? listboxes.join(' ') : undefined}
        aria-activedescendant={activeId ?? undefined}
        enterKeyHint="search"
        autoComplete="off"
        maxLength={100}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={
          variant === 'desktop'
            ? 'Search for kurti, lehenga, saree…'
            : 'Search kurti, lehenga, saree…'
        }
        className={cn(
          'min-w-0 flex-1 border-0 text-brown outline-offset-0 placeholder:text-brown-soft [&::-webkit-search-cancel-button]:hidden',
          variant === 'desktop'
            ? 'bg-transparent py-1 font-display text-28 focus-visible:outline-none lg:text-34'
            : 'h-11 bg-ivory px-3.5 text-base',
        )}
      />
      {query ? (
        variant === 'desktop' ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="min-h-11 cursor-pointer text-xs font-medium tracking-[0.2em] text-brown uppercase"
          >
            Clear
          </button>
        ) : (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="grid size-11 shrink-0 cursor-pointer place-items-center text-brown"
          >
            <X className="size-5" strokeWidth={1.4} aria-hidden />
          </button>
        )
      ) : null}
    </form>
  );

  // Screen readers hear the outcome once the results settle.
  const status = !search.ready
    ? ''
    : search.loading
      ? ''
      : search.response && search.response.total > 0
        ? `${search.response.total} ${search.response.total === 1 ? 'result' : 'results'}`
        : `No results for ${search.q}`;
  const liveStatus = (
    <p role="status" className="sr-only">
      {status}
    </p>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          showCloseButton={false}
          aria-describedby={undefined}
          onOpenAutoFocus={focusInput}
          onCloseAutoFocus={ui.restoreFocus}
          className="w-screen max-w-none overflow-y-auto bg-ivory shadow-none"
        >
          <SheetTitle className="sr-only">Search</SheetTitle>
          <div className="sticky top-0 z-[2] flex items-center gap-1 border-b border-gold-soft bg-white py-2 pr-2 pl-1">
            <SheetClose
              aria-label="Close search"
              className="grid size-11 shrink-0 cursor-pointer place-items-center text-brown"
            >
              <ArrowLeft className="size-[22px]" strokeWidth={1.4} aria-hidden />
            </SheetClose>
            {form('mobile')}
          </div>
          {liveStatus}
          <MobileBody {...view} />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={focusInput}
        onCloseAutoFocus={ui.restoreFocus}
        className={cn(
          'top-0 left-0 block max-h-dvh w-full max-w-none translate-x-0 translate-y-0 gap-0 overflow-y-auto border-b border-gold-soft p-0 shadow-menu md:max-w-none lg:p-0',
          'data-[state=closed]:slide-out-to-top-4 data-[state=open]:slide-in-from-top-4',
        )}
      >
        <DialogTitle className="sr-only">Search</DialogTitle>
        <div className="container-site flex flex-col gap-10 pt-7 pb-14">
          <div className="flex items-center justify-between gap-4">
            <Wordmark />
            <DialogClose
              aria-label="Close search"
              className="grid size-11 cursor-pointer place-items-center text-brown hover:bg-sand"
            >
              <X className="size-[22px]" strokeWidth={1.4} aria-hidden />
            </DialogClose>
          </div>
          <div className="mx-auto flex w-full max-w-[900px] items-center border-b border-brown pb-3.5 transition-colors focus-within:border-b-2 focus-within:border-gold-deep focus-within:pb-[13px]">
            {form('desktop')}
          </div>
          {liveStatus}
          <DesktopBody {...view} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
