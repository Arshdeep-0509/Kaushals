'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { ANNOUNCEMENTS } from '@/lib/constants';
import { cn } from '@/lib/utils';

const ROTATE_MS = 5000;

/**
 * Brown strip above the header. Rotates every 5s when there is more than one message;
 * pauses on hover/focus and never auto-rotates under prefers-reduced-motion.
 */
export function AnnouncementBar() {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [userNavigated, setUserNavigated] = React.useState(false);
  const count = ANNOUNCEMENTS.length;
  const multiple = count > 1;

  React.useEffect(() => {
    if (!multiple || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), ROTATE_MS);
    return () => window.clearInterval(id);
  }, [multiple, paused, count]);

  const go = (delta: 1 | -1) => {
    setUserNavigated(true);
    setIndex((i) => (i + delta + count) % count);
  };

  const message = ANNOUNCEMENTS[index] ?? ANNOUNCEMENTS[0];
  if (!message) return null;

  const arrow =
    "relative grid size-6 shrink-0 cursor-pointer place-items-center text-ivory transition-opacity hover:opacity-75 after:absolute after:-inset-2.5 after:content-['']"; // 24px icon, 44px hit area

  return (
    <div
      role="region"
      aria-label="Announcements"
      aria-roledescription={multiple ? 'carousel' : undefined}
      // Pages with their own mobile header (product) hide it below md.
      className="bg-brown text-ivory [:root:has([data-own-mobile-header])_&]:max-md:hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="container-site flex h-9 items-center justify-center gap-2 md:gap-5">
        {multiple ? (
          <button
            type="button"
            className={arrow}
            aria-label="Previous message"
            onClick={() => go(-1)}
          >
            <ChevronLeft className="size-4" strokeWidth={1.4} aria-hidden />
          </button>
        ) : null}
        <p
          // Announce only changes the user asked for, not the auto-rotation.
          aria-live={userNavigated ? 'polite' : 'off'}
          className={cn(
            'min-w-0 truncate text-center uppercase',
            'text-[11px] tracking-[0.12em] md:text-xs md:tracking-[0.18em]',
          )}
        >
          <span className="md:hidden">{message.short}</span>
          <span className="hidden md:inline">{message.text}</span>
        </p>
        {multiple ? (
          <button type="button" className={arrow} aria-label="Next message" onClick={() => go(1)}>
            <ChevronRight className="size-4" strokeWidth={1.4} aria-hidden />
          </button>
        ) : null}
      </div>
    </div>
  );
}
