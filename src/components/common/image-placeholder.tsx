import * as React from 'react';
import NextImage from 'next/image';
import { ImageIcon } from 'lucide-react';

import type { Image } from '@/lib/types';
import { cn } from '@/lib/utils';

export type ImageRatio = '3/4' | '4/5' | '9/16' | '16/9' | '1/1' | (string & {});

export type ImageTone = 'light' | 'dark' | 'sand';

type BaseProps = {
  /** CSS aspect ratio, e.g. '3/4'. */
  ratio: ImageRatio;
  /** Placeholder caption, e.g. "Front · 3:4". Falls back to image.label / image.alt. */
  label?: string;
  tone?: ImageTone;
  className?: string;
  /** Overlay slot: badges, buttons, captions. Position children absolutely. */
  children?: React.ReactNode;
  /** Above-the-fold image: preloads it (next/image `preload`). */
  priority?: boolean;
  /** Hide from assistive tech, e.g. a thumbnail inside a link that already has a name. */
  decorative?: boolean;
  /** Placeholder background override from design-tokens (e.g. instagramTones). */
  background?: string;
};

/** `sizes` is required whenever a real image may render. */
type ImagePlaceholderProps = BaseProps &
  ({ image?: undefined; sizes?: string } | { image: Image; sizes: string });

const toneClasses: Record<ImageTone, string> = {
  light: 'bg-gold-soft text-placeholder-ink',
  dark: 'bg-espresso text-ivory/75',
  sand: 'bg-sand text-placeholder-ink',
};

/**
 * Fixed-ratio image slot. Renders next/image when `image.url` exists, otherwise a labelled
 * placeholder so layouts are final before photography arrives.
 */
export function ImagePlaceholder({
  ratio,
  label,
  tone = 'light',
  className,
  children,
  priority = false,
  decorative = false,
  background,
  image,
  sizes,
}: ImagePlaceholderProps) {
  const aspectRatio = ratio.replace('/', ' / ');
  const caption = label ?? image?.label ?? image?.alt ?? '';

  if (image?.url) {
    return (
      <div
        className={cn('relative overflow-hidden', toneClasses[tone], className)}
        style={{ aspectRatio }}
      >
        <NextImage
          src={image.url}
          alt={decorative ? '' : image.alt}
          fill
          sizes={sizes}
          preload={priority}
          className="object-cover"
        />
        {children}
      </div>
    );
  }

  return (
    <div
      className={cn('relative overflow-hidden', toneClasses[tone], className)}
      style={{ aspectRatio, ...(background ? { backgroundColor: background } : {}) }}
    >
      <div
        {...(decorative
          ? { 'aria-hidden': true }
          : { role: 'img', 'aria-label': caption || 'Image placeholder' })}
        className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-4 text-center"
      >
        <ImageIcon className="size-7" strokeWidth={1.2} aria-hidden />
        {caption ? (
          <span className="text-[11px] leading-snug tracking-[0.18em] uppercase" aria-hidden>
            {caption}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}
