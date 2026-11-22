import Link from 'next/link';

import { ROUTES, SITE_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';

type WordmarkProps = {
  /** current: inherit the parent's text colour (the header switches it). */
  tone?: 'brown' | 'ivory' | 'current';
  className?: string;
};

/** Text wordmark linking home. A logo SVG will replace the text later; keep this API. */
export function Wordmark({ tone = 'brown', className }: WordmarkProps) {
  return (
    <Link
      href={ROUTES.home}
      aria-label={`${SITE_NAME} — home`}
      className={cn(
        'inline-flex min-h-11 items-center text-wordmark whitespace-nowrap',
        tone === 'brown' && 'text-brown hover:text-ink',
        tone === 'ivory' && 'text-ivory hover:text-gold-soft',
        tone === 'current' && 'text-current hover:opacity-80',
        className,
      )}
    >
      Kaushal’s
    </Link>
  );
}
