'use client';

import * as React from 'react';
import Form from 'next/form';
import { Search, X } from 'lucide-react';

import { addRecentSearch } from '@/components/layout/recent-searches';
import { ROUTES } from '@/lib/constants';
import { track } from '@/lib/analytics';

/**
 * The search box on /search, pre-filled with the current query. A GET form to /search?q=
 * (works without JS); submitting saves the query to recent searches.
 */
export function SearchField({ defaultValue }: { defaultValue: string }) {
  const [value, setValue] = React.useState(defaultValue);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // A new query arrived through navigation (a suggestion, back/forward): show it.
  const [shown, setShown] = React.useState(defaultValue);
  if (shown !== defaultValue) {
    setShown(defaultValue);
    setValue(defaultValue);
  }

  return (
    <Form
      action={ROUTES.search}
      role="search"
      onSubmit={(event) => {
        const query = value.trim();
        if (!query) {
          event.preventDefault();
          inputRef.current?.focus();
          return;
        }
        addRecentSearch(query);
        track('search', { search_term: query });
      }}
      className="flex w-full max-w-[640px] items-center gap-3 border-b border-brown pb-2.5 transition-colors focus-within:border-gold-deep max-md:gap-1 max-md:border max-md:border-line max-md:bg-white max-md:pb-0 max-md:pl-3.5"
    >
      <Search className="size-5 shrink-0 text-brown max-md:hidden" strokeWidth={1.4} aria-hidden />
      <label htmlFor="search-page-q" className="sr-only">
        Search products
      </label>
      <input
        ref={inputRef}
        id="search-page-q"
        name="q"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={100}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search for kurti, lehenga, saree…"
        className="h-11 min-w-0 flex-1 bg-transparent text-base text-brown placeholder:text-placeholder-ink focus-visible:outline-none md:font-display md:text-22 lg:text-26 [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setValue('');
            inputRef.current?.focus();
          }}
          className="grid size-11 shrink-0 cursor-pointer place-items-center text-brown"
        >
          <X className="size-5" strokeWidth={1.4} aria-hidden />
        </button>
      ) : null}
      <button
        type="submit"
        aria-label="Search"
        className="grid size-11 shrink-0 cursor-pointer place-items-center text-brown md:hidden"
      >
        <Search className="size-5" strokeWidth={1.4} aria-hidden />
      </button>
    </Form>
  );
}
