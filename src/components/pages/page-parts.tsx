import Link from 'next/link';
import { ChevronDown, MessageCircle } from 'lucide-react';

import { ItalicTitle } from '@/components/common/italic-title';
import { Ornament } from '@/components/common/ornament';
import { Button } from '@/components/ui/button';
import { CONTACT, ROUTES } from '@/lib/constants';
import { CONTACT_LINKS } from '@/lib/contact';
import type { TocEntry } from '@/lib/pages/content';
import { cn } from '@/lib/utils';
import { Breadcrumbs } from '@/components/common/breadcrumbs';
import { env } from '@/lib/env';

/* Server-rendered pieces shared by the content pages (and the contact page). */

/** Headings that "On this page" jumps to: clear of the sticky header, plus some air. */
export const anchorOffset = 'scroll-mt-21 md:scroll-mt-27';

/** White band: eyebrow, title with an italic part, then an ornament or one line of text. */
export function PageHero({
  eyebrow,
  title,
  italic,
  intro,
  path,
}: {
  eyebrow: string;
  title: string;
  italic?: string;
  intro?: string;
  /** The page's own path: shows "Home / Title" above the eyebrow, with BreadcrumbList data. */
  path?: string;
}) {
  return (
    <div className="border-b border-gold-soft bg-white">
      <div className="mx-auto flex max-w-[900px] flex-col items-center gap-2.5 px-5 pt-9 pb-7 text-center md:gap-3 md:px-8 md:pt-14 md:pb-10 lg:gap-3.5 lg:pt-18 lg:pb-14">
        {path ? (
          <Breadcrumbs
            items={[
              { label: 'Home', href: ROUTES.home },
              { label: title, href: path },
            ]}
            siteUrl={env.NEXT_PUBLIC_SITE_URL}
            className="mb-1 [&_ol]:justify-center"
          />
        ) : null}
        <p className="text-eyebrow text-brown-soft md:text-xs">{eyebrow}</p>
        <h1 className="font-display text-32 leading-[1.15] text-brown md:text-42 lg:text-fluid-34-52">
          <ItalicTitle title={title} italic={italic} />
        </h1>
        {intro ? (
          <p className="text-sm text-brown-soft md:text-15 lg:text-base">{intro}</p>
        ) : (
          <Ornament />
        )}
      </div>
    </div>
  );
}

/** "Still have a question?": a row on md+; mobile leads with WhatsApp and email. */
export function QuestionCallout() {
  const action = 'h-13 text-13 font-medium tracking-[0.18em] uppercase';
  return (
    <section
      aria-labelledby="still-a-question"
      className="flex flex-col gap-3 border border-gold-soft bg-white p-[22px] text-brown md:flex-row md:items-center md:justify-between md:gap-5 md:p-7 lg:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id="still-a-question" className="font-display text-xl md:text-22">
          Still have a question?
        </h2>
        <p className="text-sm text-brown-soft">
          We reply within {CONTACT.replyTime}
          <span className="max-lg:hidden">
            {' '}
            · {CONTACT.email} · {CONTACT.whatsapp}
          </span>
        </p>
      </div>
      <Button asChild className={cn(action, 'hidden shrink-0 px-7 md:inline-flex')}>
        <Link href={ROUTES.contact}>Contact us</Link>
      </Button>
      <div className="flex flex-col gap-3 md:hidden">
        <Button asChild size="full" className={action}>
          <a href={CONTACT_LINKS.whatsapp} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-[18px]" strokeWidth={1.4} aria-hidden />
            Chat on WhatsApp
          </a>
        </Button>
        <Button asChild size="full" variant="outline" className={action}>
          <a href={CONTACT_LINKS.email}>Email us</a>
        </Button>
      </div>
    </section>
  );
}

function TocLinks({ entries }: { entries: TocEntry[] }) {
  return (
    <ul className="flex flex-col">
      {entries.map(({ id, text }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            className="flex min-h-11 items-center py-1 text-sm leading-snug text-brown-soft hover:text-brown hover:underline hover:decoration-gold hover:underline-offset-4 xl:min-h-9"
          >
            {text}
          </a>
        </li>
      ))}
    </ul>
  );
}

const tocTitle = 'text-11 font-medium tracking-[0.2em] text-brown uppercase';

/** "On this page" as a closed disclosure, until there is room for the sidebar (xl). */
export function TocDisclosure({ entries }: { entries: TocEntry[] }) {
  if (entries.length < 2) return null;
  return (
    <details className="group border border-gold-soft bg-white px-4 xl:hidden">
      <summary
        className={cn(
          tocTitle,
          'flex min-h-12 cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden',
        )}
      >
        On this page
        <ChevronDown
          className="size-[18px] transition-transform duration-(--duration-fast) ease-luxe group-open:rotate-180"
          strokeWidth={1.4}
          aria-hidden
        />
      </summary>
      <nav aria-label="On this page" className="border-t border-sand py-2">
        <TocLinks entries={entries} />
      </nav>
    </details>
  );
}

/** "On this page" beside the text (xl), following the header as it hides and returns. */
export function TocSidebar({ entries }: { entries: TocEntry[] }) {
  if (entries.length < 2) return null;
  return (
    <nav
      aria-label="On this page"
      className="sticky top-27 hidden w-[180px] shrink-0 self-start border-l border-gold-soft pl-5 transition-[top] xl:block [:root:has(header[data-hidden])_&]:top-6"
    >
      <p className={cn(tocTitle, 'mb-2')}>On this page</p>
      <TocLinks entries={entries} />
    </nav>
  );
}
