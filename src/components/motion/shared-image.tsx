'use client';

import * as React from 'react';
import { ViewTransition } from 'react';

/*
 * Card image -> product gallery: the same image morphs into place when a product opens
 * from a card (React <ViewTransition>, the browser's View Transitions API). Where that is
 * unsupported the page simply fades in (template.tsx); with reduced motion the morph is off
 * (globals.css). The pair only forms when the product page renders in the navigation's
 * commit (prefetched); otherwise it falls back to the fade.
 */

export const sharedImageName = (handle: string) => `product-image-${handle}`;

/**
 * Wraps an image that takes part in the morph. Unnamed (inert) unless `active`: a product
 * can appear twice on one page (two rails), and duplicate names would cancel the transition,
 * so a card names itself only when it is the one being opened.
 */
export function SharedImage({
  handle,
  active = true,
  children,
}: {
  handle: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <ViewTransition
      name={active ? sharedImageName(handle) : undefined}
      share="morph"
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
