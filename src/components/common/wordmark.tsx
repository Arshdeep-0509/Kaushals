import Link from 'next/link';

import { ROUTES, SITE_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';

type WordmarkProps = {
  /** current: inherit the parent's text colour (the header switches it). */
  tone?: 'brown' | 'ivory' | 'current';
  /** compact: mobile top bars (17px). checkout: the checkout header (20px, 26px from md). */
  size?: 'default' | 'compact' | 'checkout';
  className?: string;
};

// Applied after cn(): tailwind-merge would otherwise drop text-wordmark (family, case,
// tracking) for a plain font size.
const SIZES = {
  default: '',
  compact: 'text-17! tracking-[0.26em]!',
  checkout: 'text-20! md:text-26!',
};

/** Text wordmark linking home. A logo SVG will replace the text later; keep this API. */
export function Wordmark({ tone = 'brown', size = 'default', className }: WordmarkProps) {
  return (
    <Link
      href={ROUTES.home}
      aria-label={`${SITE_NAME} — home`}
      className={`${cn(
        'inline-flex min-h-11 items-center text-wordmark whitespace-nowrap',
        tone === 'brown' && 'text-brown hover:text-ink',
        tone === 'ivory' && 'text-ivory hover:text-gold-soft',
        tone === 'current' && 'text-current hover:opacity-80',
        className,
      )} ${SIZES[size]}`.trim()}
    >
      Kaushal’s
    </Link>
  );
}
