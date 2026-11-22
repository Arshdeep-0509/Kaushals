'use client';

import * as React from 'react';
import { motion } from 'motion/react';

import {
  ImagePlaceholder,
  type ImageRatio,
  type ImageTone,
} from '@/components/common/image-placeholder';
import type { Image } from '@/lib/types';
import { cn } from '@/lib/utils';

import { VIEWPORT_MARGIN } from './reveal';
import { useReducedMotionSafe } from './use-reduced-motion-safe';

type ImageRevealProps = {
  ratio: ImageRatio;
  label?: string;
  tone?: ImageTone;
  image?: Image;
  /** Required when `image` may have a url. */
  sizes?: string;
  priority?: boolean;
  decorative?: boolean;
  className?: string;
  children?: React.ReactNode;
};

/**
 * Image tile that settles in from a 1.04 zoom as it enters the viewport. The outer box
 * clips the zoom and reserves the space, so nothing shifts.
 */
export function ImageReveal({
  ratio,
  label,
  tone = 'light',
  image,
  sizes = '100vw',
  priority,
  decorative,
  className,
  children,
}: ImageRevealProps) {
  const presets = useReducedMotionSafe();
  const toneBg = tone === 'dark' ? 'bg-espresso' : tone === 'sand' ? 'bg-sand' : 'bg-gold-soft';

  return (
    <div
      className={cn('relative overflow-hidden', toneBg, className)}
      style={{ aspectRatio: ratio.replace('/', ' / ') }}
    >
      <motion.div
        className="absolute inset-0"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2, margin: VIEWPORT_MARGIN }}
        variants={presets.revealImage}
      >
        {image ? (
          <ImagePlaceholder
            ratio={ratio}
            tone={tone}
            label={label}
            image={image}
            sizes={sizes}
            priority={priority}
            decorative={decorative}
            className="size-full"
          />
        ) : (
          <ImagePlaceholder
            ratio={ratio}
            tone={tone}
            label={label}
            decorative={decorative}
            className="size-full"
          />
        )}
      </motion.div>
      {children}
    </div>
  );
}
