import * as React from 'react';
import Link from 'next/link';

import { cn } from '@/lib/utils';

import { Ornament } from './ornament';

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  /** Part of `title` set in italic Playfair. Appended if it does not occur in `title`. */
  titleItalic?: string;
  align?: 'center' | 'left';
  /** Gold divider under the title. Defaults to true when centred. */
  ornament?: boolean;
  /** "View all" style link, shown on the right when align="left". */
  action?: { label: string; href: string };
  as?: 'h2' | 'h3';
  id?: string;
  className?: string;
};

function renderTitle(title: string, italic?: string) {
  if (!italic) return title;
  const index = title.indexOf(italic);
  if (index === -1) {
    return (
      <>
        {title} <em className="italic">{italic}</em>
      </>
    );
  }
  return (
    <>
      {title.slice(0, index)}
      <em className="italic">{italic}</em>
      {title.slice(index + italic.length)}
    </>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  titleItalic,
  align = 'center',
  ornament,
  action,
  as: Heading = 'h2',
  id,
  className,
}: SectionHeadingProps) {
  const centered = align === 'center';
  const showOrnament = ornament ?? centered;

  const text = (
    <div
      className={cn('flex flex-col gap-2.5', centered ? 'items-center text-center' : 'items-start')}
    >
      {eyebrow ? <p className="text-eyebrow">{eyebrow}</p> : null}
      <Heading id={id} className="text-h2 text-brown">
        {renderTitle(title, titleItalic)}
      </Heading>
      {showOrnament ? <Ornament variant={centered ? 'center' : 'left'} className="mt-2" /> : null}
    </div>
  );

  return (
    <div
      className={cn(
        'mb-5 md:mb-7 lg:mb-10',
        !centered && 'flex flex-wrap items-end justify-between gap-x-6 gap-y-3',
        className,
      )}
    >
      {text}
      {!centered && action ? (
        <Link
          href={action.href}
          className="inline-flex min-h-11 items-center py-2.5 text-label text-brown underline decoration-gold decoration-1 underline-offset-[6px] hover:text-ink"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
