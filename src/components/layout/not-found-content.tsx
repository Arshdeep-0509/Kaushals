import Link from 'next/link';

import { Ornament } from '@/components/common/ornament';
import { SearchFieldButton } from '@/components/layout/search-field-button';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';

const CATEGORIES = [
  { label: 'Kurti', href: ROUTES.collection('kurti') },
  { label: 'Lehenga', href: ROUTES.collection('lehenga') },
  { label: 'Saree', href: ROUTES.collection('saree') },
];

/** 404 body, per the NotFound artboards (desktop / tablet / mobile). */
export function NotFoundContent() {
  return (
    <div className="mx-auto flex max-w-[720px] flex-col items-center gap-[18px] px-5 pt-16 pb-14 text-center md:max-w-[560px] md:gap-5 md:px-0 md:pt-24 md:pb-28 lg:max-w-[720px] lg:gap-[22px] lg:px-4 lg:pt-28 lg:pb-32">
      {/*
        Decorative numeral (artboard: gold-deep italic). Generated content, not text: at 2.6:1
        on ivory it is ornament, and the h1 below says what happened.
      */}
      <span
        aria-hidden
        className="font-display text-104 leading-none text-gold-deep italic before:content-['404'] md:text-132 lg:text-160"
      />
      <Ornament />
      <h1 className="text-h2 text-brown">This page has slipped away</h1>
      <p className="text-15 leading-[1.65] text-brown md:text-base md:leading-[1.7] lg:max-w-[460px]">
        <span className="lg:hidden">It may have moved. Try a search, or explore a collection.</span>
        <span className="hidden lg:inline">
          The page you’re looking for may have moved. Try a search, or explore our collections.
        </span>
      </p>
      <SearchFieldButton className="lg:mt-2" />
      <div className="grid w-full grid-cols-3 gap-2 md:flex md:w-auto md:flex-wrap md:justify-center md:gap-2.5 lg:mt-4 lg:gap-3">
        {CATEGORIES.map((c) => (
          <Button
            key={c.href}
            asChild
            variant="outline"
            className="h-13 px-2 tracking-[0.14em] md:px-[26px] md:tracking-[0.2em]"
          >
            <Link href={c.href}>{c.label}</Link>
          </Button>
        ))}
        <Button asChild className="col-span-3 h-13 md:col-span-1 md:px-[26px]">
          <Link href={ROUTES.home}>Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
