'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Search, SearchX, X } from 'lucide-react';

import { ImagePlaceholder, ProductCard, SkeletonCard, Wordmark } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-media-query';
import { searchAction, type SearchResponse } from '@/app/actions/search';
import {
  MEGA_MENU,
  POPULAR_SEARCHES,
  ROUTES,
  SEARCH_MIN_CHARS,
  SEARCH_SUGGESTIONS,
  TRENDING_SEARCHES,
} from '@/lib/constants';
import type { ProductCardData } from '@/lib/types';
import { cn } from '@/lib/utils';

import { addRecentSearch, clearRecentSearches, useRecentSearches } from './recent-searches';
import { useUI } from './ui-provider';

const DEBOUNCE_MS = 250;
const CATEGORY_LINKS = MEGA_MENU.columns[0]?.links.filter((l) => l.href !== ROUTES.shop) ?? [];
const ALL_COLLECTION_LINKS = MEGA_MENU.columns.flatMap((c) => c.links);

/* ------------------------------------------------------------------ Live search */

function useLiveSearch(query: string) {
  const q = query.trim();
  const [response, setResponse] = React.useState<SearchResponse | null>(null);
  const latest = React.useRef(q);

  React.useEffect(() => {
    latest.current = q;
    if (q.length < SEARCH_MIN_CHARS) return;
    const timer = window.setTimeout(() => {
      searchAction(q)
        .then((result) => {
          // Ignore responses for queries the user has already typed past.
          if (latest.current === result.query) setResponse(result);
        })
        .catch((error: unknown) => {
          console.error('[search] searchAction failed', error);
          if (latest.current === q) setResponse({ query: q, products: [], total: 0, popular: [] });
        });
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [q]);

  const ready = q.length >= SEARCH_MIN_CHARS;
  const current = ready && response?.query === q ? response : null;
  return { q, ready, loading: ready && !current, response: current };
}

/* --------------------------------------------------------------------- Helpers */

function Highlight({ text, match }: { text: string; match: string }) {
  const index = text.toLowerCase().indexOf(match.toLowerCase());
  if (!match || index === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <strong className="font-medium">{text.slice(index, index + match.length)}</strong>
      {text.slice(index + match.length)}
    </>
  );
}

function suggestionsFor(q: string) {
  const lower = q.toLowerCase();
  return SEARCH_SUGGESTIONS.filter((s) => s.includes(lower)).slice(0, 4);
}

function collectionsFor(q: string) {
  const lower = q.toLowerCase();
  const seen = new Set<string>();
  return ALL_COLLECTION_LINKS.filter((l) => {
    if (seen.has(l.href) || !l.label.toLowerCase().includes(lower)) return false;
    seen.add(l.href);
    return true;
  }).slice(0, 3);
}

const sectionHeading = 'text-xs font-medium tracking-[0.22em] text-brown-soft uppercase';
const pill =
  'inline-flex h-10 cursor-pointer items-center border border-line bg-white px-3.5 text-sm text-brown hover:border-brown';

/* ------------------------------------------------------------------ Sub-views */

type ViewProps = {
  query: string;
  search: ReturnType<typeof useLiveSearch>;
  onSearch: (term: string) => void;
};

function ResultsGrid({ products, className }: { products: ProductCardData[]; className?: string }) {
  return (
    <ul className={cn('grid gap-x-3 gap-y-6 md:gap-5', className)}>
      {products.map((product, i) => (
        <li key={product.handle} className={cn('min-w-0', i >= 6 && 'md:max-lg:hidden')}>
          <ProductCard
            product={product}
            variant="compact"
            showQuickAdd={false}
            sizes="(min-width: 1024px) 20vw, (min-width: 768px) 30vw, 50vw"
          />
        </li>
      ))}
    </ul>
  );
}

function NoResults({
  query,
  popular,
  onSearch,
  columns,
}: {
  query: string;
  popular: ProductCardData[];
  onSearch: (term: string) => void;
  columns: string;
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-3">
        <SearchX className="size-8 text-gold-deep" strokeWidth={1.2} aria-hidden />
        <p className="font-display text-2xl text-brown" role="status">
          No results for &ldquo;{query}&rdquo;
        </p>
        <ul className="list-disc pl-5 text-small text-brown-soft">
          <li>Check the spelling.</li>
          <li>Try a broader word, like kurti, lehenga or saree.</li>
          <li>Search by colour or fabric, like ivory or chanderi.</li>
        </ul>
        <div className="mt-2 flex flex-wrap gap-2">
          {POPULAR_SEARCHES.map((term) => (
            <button
              key={term}
              type="button"
              className={cn(pill, 'rounded-full')}
              onClick={() => onSearch(term)}
            >
              {term}
            </button>
          ))}
        </div>
      </div>
      {popular.length ? (
        <div className="flex flex-col gap-4">
          <h3 className={sectionHeading}>Popular right now</h3>
          <ResultsGrid products={popular} className={columns} />
        </div>
      ) : null}
    </div>
  );
}

function DesktopBody({ query, search, onSearch }: ViewProps) {
  const { q, ready, loading, response } = search;
  const suggestions = ready ? suggestionsFor(q) : [];
  const collections = ready ? collectionsFor(q) : [];
  const recent = useRecentSearches();

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-wrap gap-12">
      <div className="flex flex-[1_1_220px] flex-col gap-7">
        {suggestions.length ? (
          <div className="flex flex-col gap-3">
            <h2 className={sectionHeading}>Suggestions</h2>
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSearch(s)}
                className="cursor-pointer self-start py-1 text-left text-[15px] text-brown hover:underline"
              >
                <Highlight text={s} match={q} />
              </button>
            ))}
          </div>
        ) : null}
        {collections.length ? (
          <div className="flex flex-col gap-3">
            <h2 className={sectionHeading}>Collections</h2>
            {collections.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className="self-start py-1 text-[15px] text-brown hover:underline"
              >
                {c.label}
              </Link>
            ))}
          </div>
        ) : null}
        {!ready && recent.length ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className={sectionHeading}>Recent searches</h2>
              <button
                type="button"
                onClick={clearRecentSearches}
                className="min-h-11 cursor-pointer text-xs tracking-[0.14em] text-brown-soft uppercase underline underline-offset-4"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recent.map((term) => (
                <button key={term} type="button" className={pill} onClick={() => onSearch(term)}>
                  {term}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="flex flex-col gap-3">
          <h2 className={sectionHeading}>Popular searches</h2>
          <div className="flex flex-wrap gap-2">
            {POPULAR_SEARCHES.map((term) => (
              <button key={term} type="button" className={pill} onClick={() => onSearch(term)}>
                {term}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className="flex min-w-0 flex-[999_1_560px] flex-col gap-5"
        aria-live="polite"
        aria-busy={loading}
      >
        {!ready ? (
          <>
            <h2 className={sectionHeading}>Shop by category</h2>
            <div className="grid grid-cols-3 gap-5">
              {CATEGORY_LINKS.map((c) => (
                <Link key={c.href} href={c.href} className="flex flex-col gap-3 text-brown">
                  <ImagePlaceholder ratio="4/5" label={`${c.label} · 4:5`} decorative />
                  <span className="font-display text-lg">{c.label}</span>
                </Link>
              ))}
            </div>
          </>
        ) : loading ? (
          <>
            <h2 className={sectionHeading}>Products</h2>
            <div
              className="grid grid-cols-3 gap-5 lg:grid-cols-4"
              role="status"
              aria-label="Searching"
            >
              {Array.from({ length: 4 }, (_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </>
        ) : response && response.total > 0 ? (
          <>
            <h2 className={sectionHeading}>
              Products <span className="tracking-normal normal-case">({response.total})</span>
            </h2>
            <ResultsGrid products={response.products} className="grid-cols-3 lg:grid-cols-4" />
            <Button className="mt-2 self-start" onClick={() => onSearch(query)}>
              View all results for &ldquo;{q}&rdquo;
            </Button>
          </>
        ) : response ? (
          <NoResults
            query={q}
            popular={response.popular}
            onSearch={onSearch}
            columns="grid-cols-3 lg:grid-cols-4"
          />
        ) : null}
      </div>
    </div>
  );
}

function MobileBody({ query, search, onSearch }: ViewProps) {
  const { q, ready, loading, response } = search;
  const recent = useRecentSearches();

  if (!ready) {
    return (
      <div className="flex flex-col gap-7 px-5 py-6">
        {recent.length ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className={sectionHeading}>Recent searches</h2>
              <button
                type="button"
                onClick={clearRecentSearches}
                className="min-h-11 cursor-pointer text-xs tracking-[0.14em] text-brown-soft uppercase underline underline-offset-4"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recent.map((term) => (
                <button
                  key={term}
                  type="button"
                  className={cn(pill, 'rounded-full')}
                  onClick={() => onSearch(term)}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="flex flex-col gap-3">
          <h2 className={sectionHeading}>Trending</h2>
          <div className="flex flex-wrap gap-2">
            {TRENDING_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                className={cn(pill, 'rounded-full')}
                onClick={() => onSearch(term)}
              >
                {term}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <h2 className={sectionHeading}>Shop by category</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {CATEGORY_LINKS.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className="flex flex-col gap-2 text-center text-brown"
              >
                <ImagePlaceholder ratio="3/4" label="3:4" decorative />
                <span className="font-display text-base">{c.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const suggestions = suggestionsFor(q);
  const collections = collectionsFor(q);

  return (
    <div className="flex flex-col" aria-live="polite" aria-busy={loading}>
      {suggestions.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onSearch(s)}
          className="flex min-h-13 cursor-pointer items-center gap-3.5 border-b border-sand px-5 text-left text-[15px] text-brown"
        >
          <Search className="size-[18px] shrink-0 text-brown-soft" strokeWidth={1.4} aria-hidden />
          <span>
            <Highlight text={s} match={q} />
          </span>
        </button>
      ))}
      {collections.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          className="flex min-h-13 items-center gap-3.5 border-b border-sand px-5 text-[15px] text-brown"
        >
          <Search className="size-[18px] shrink-0 text-brown-soft" strokeWidth={1.4} aria-hidden />
          <span>
            in <strong className="font-medium">{c.label}</strong> collection
          </span>
        </Link>
      ))}

      <div className="flex flex-col gap-3.5 px-5 py-6">
        {loading ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-4" role="status" aria-label="Searching">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : response && response.total > 0 ? (
          <>
            <h2 className={sectionHeading}>Products</h2>
            <ResultsGrid products={response.products.slice(0, 4)} className="grid-cols-2" />
            <Button size="full" className="mt-1.5" onClick={() => onSearch(query)}>
              See all {response.total} {response.total === 1 ? 'result' : 'results'}
            </Button>
          </>
        ) : response ? (
          <NoResults
            query={q}
            popular={response.popular}
            onSearch={onSearch}
            columns="grid-cols-2"
          />
        ) : null}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- Overlay */

/**
 * Site search. Opened from the header, tab bar, mobile menu or Cmd/Ctrl+K.
 * md+: top panel (Dialog). Mobile: full-screen Sheet.
 */
export function SearchOverlay() {
  const ui = useUI();
  const router = useRouter();
  const isMobile = useIsMobile();
  const open = ui.isOpen('search');
  const [query, setQuery] = React.useState('');
  const search = useLiveSearch(query);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const { openOverlay, closeOverlay, setOverlay } = ui;

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openOverlay('search');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openOverlay]);

  const goToResults = (term: string) => {
    const t = term.trim();
    if (!t) return;
    addRecentSearch(t);
    setQuery(t);
    closeOverlay('search');
    router.push(ROUTES.searchFor(t));
  };

  const onOpenChange = (next: boolean) => setOverlay('search', next);
  const focusInput = (event: Event) => {
    event.preventDefault();
    inputRef.current?.focus();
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
        enterKeyHint="search"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={
          variant === 'desktop'
            ? 'Search for kurti, lehenga, saree…'
            : 'Search kurti, lehenga, saree…'
        }
        className={cn(
          'min-w-0 flex-1 border-0 text-brown outline-offset-0 placeholder:text-brown-soft [&::-webkit-search-cancel-button]:hidden',
          variant === 'desktop'
            ? 'bg-transparent py-1 font-display text-[28px] focus-visible:outline-none lg:text-[34px]'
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
          <MobileBody query={query} search={search} onSearch={goToResults} />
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
          <DesktopBody query={query} search={search} onSearch={goToResults} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
