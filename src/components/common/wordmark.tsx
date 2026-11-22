import Link from 'next/link';

import { ROUTES, SITE_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';

type WordmarkProps = {
  tone?: 'brown' | 'ivory';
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
        tone === 'brown' ? 'text-brown hover:text-ink' : 'text-ivory hover:text-gold-soft',
        className,
      )}
    >
      Kaushal’s
    </Link>
  );
}
