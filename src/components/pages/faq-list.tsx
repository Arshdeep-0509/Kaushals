'use client';

import * as React from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Input } from '@/components/ui/input';
import { ROUTES } from '@/lib/constants';
import { matchesFaq } from '@/lib/pages/content';
import type { BlockOf } from '@/lib/pages/types';

import { richText } from './rich-text';

/**
 * FAQ groups: one open question per group, the very first one open to begin with. The
 * search box filters questions and answers as you type. Answers are already sanitised on
 * the server (lib/pages/content).
 */
export function FaqList({ groups }: { groups: BlockOf<'faqGroup'>[] }) {
  const [query, setQuery] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);
  const searching = query.trim() !== '';
  const shown = groups
    .map((group) => ({ ...group, items: group.items.filter((item) => matchesFaq(item, query)) }))
    .filter((group) => group.items.length > 0);
  const count = shown.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <div className="flex flex-col gap-8 md:gap-9 lg:gap-10">
      <div role="search" className="relative">
        <label htmlFor="faq-search" className="sr-only">
          Search help topics
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-brown-soft"
          strokeWidth={1.4}
          aria-hidden
        />
        <Input
          ref={inputRef}
          id="faq-search"
          type="search"
          autoComplete="off"
          maxLength={80}
          placeholder="Search help topics"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="pr-12 pl-11 [&::-webkit-search-cancel-button]:hidden"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 cursor-pointer place-items-center text-brown"
          >
            <X className="size-[18px]" strokeWidth={1.4} aria-hidden />
          </button>
        ) : null}
        <p role="status" className="sr-only">
          {searching ? `${count} ${count === 1 ? 'question' : 'questions'} found` : ''}
        </p>
      </div>

      {shown.map((group) => (
        <section key={group.title} aria-labelledby={`faq-${groupId(group.title)}`}>
          <h2
            id={`faq-${groupId(group.title)}`}
            className="mb-1 font-display text-[22px] leading-tight text-brown md:mb-1.5 md:text-[26px] lg:mb-2"
          >
            {group.title}
          </h2>
          <Accordion
            type="single"
            collapsible
            defaultValue={group.title === groups[0]?.title ? groups[0]?.items[0]?.q : undefined}
          >
            {group.items.map((item) => (
              <AccordionItem key={item.q} value={item.q} className="border-gold-soft">
                {/* The size replaces text-label's, so weight and case are restated. */}
                <AccordionTrigger className="min-h-15 py-2 text-[15px] font-normal tracking-normal normal-case md:text-base">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-[15px] leading-[1.7]">
                  <div className={richText} dangerouslySetInnerHTML={{ __html: item.a }} />
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      ))}

      {shown.length === 0 ? (
        <div className="flex flex-col items-start gap-2 text-brown">
          <p className="font-display text-[22px]">No help topics match “{query.trim()}”</p>
          <p className="text-[15px] text-brown-soft">
            Try another word, or{' '}
            <Link
              href={ROUTES.contact}
              className="text-brown underline decoration-gold underline-offset-4"
            >
              ask us directly
            </Link>
            .
          </p>
        </div>
      ) : null}
    </div>
  );
}

const groupId = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
