'use client';

import Link from 'next/link';

import { NewsletterForm } from '@/components/layout/newsletter-form';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';
import type { CollectionResult } from '@/lib/types';
import { cn } from '@/lib/utils';

import { chipText } from './applied-chips';

/** Dashed box on md+ (desktop and tablet artboards); a plain block on mobile. */
const frame =
  'flex flex-col items-center gap-2.5 py-6 text-center md:gap-3 md:border md:border-dashed md:border-line md:px-6 md:py-12';
const title = 'font-display text-[22px] leading-tight text-brown md:text-2xl lg:text-[26px]';
const actions = 'mt-1.5 flex w-full flex-col gap-2.5 md:w-auto md:flex-row md:gap-3';
const action = 'h-[50px] w-full px-6 md:w-auto';

/**
 * Filters leave nothing: name the single filter whose removal brings back the most pieces
 * (computed on the server) and offer to remove it, or to clear everything. The applied chips
 * above stay removable.
 */
export function NoMatches({
  suggestion,
  onRemove,
  onClearAll,
}: {
  suggestion: CollectionResult['suggestion'];
  onRemove: (chip: NonNullable<CollectionResult['suggestion']>['chip']) => void;
  onClearAll: () => void;
}) {
  const label = suggestion ? chipText(suggestion.chip) : null;
  return (
    <div className={frame}>
      <h2 className={title}>No pieces match these filters</h2>
      {suggestion ? (
        <p className="text-sm text-brown-soft md:text-[15px]">
          Removing <strong className="font-medium text-brown">{label}</strong> would show{' '}
          {suggestion.total} {suggestion.total === 1 ? 'piece' : 'pieces'}.
        </p>
      ) : (
        <p className="text-sm text-brown-soft md:text-[15px]">Try removing a filter or two.</p>
      )}
      <div className={actions}>
        {suggestion ? (
          <Button onClick={() => onRemove(suggestion.chip)} className={action}>
            Remove {label}
          </Button>
        ) : null}
        <Button variant="outline" onClick={onClearAll} className={action}>
          Clear all filters
        </Button>
      </div>
    </div>
  );
}

/** The collection itself has no products yet (no filters involved). */
export function CollectionEmpty({ className }: { className?: string }) {
  return (
    <div className={cn(frame, 'gap-4 md:gap-4', className)}>
      <h2 className={title}>New pieces arriving soon</h2>
      <p className="max-w-[440px] text-sm text-brown-soft md:text-[15px]">
        This collection is being restocked. Explore everything else in the meantime, or hear first
        when it lands.
      </p>
      <Button asChild variant="outline" className={action}>
        <Link href={ROUTES.shop}>Shop all products</Link>
      </Button>
      <div className="mt-2 w-full max-w-[360px] text-left">
        <NewsletterForm
          id="collection-empty-newsletter"
          label="Tell me when new pieces arrive"
          variant="light"
          labelClassName="text-label text-brown"
        />
      </div>
    </div>
  );
}
