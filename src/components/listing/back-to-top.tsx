'use client';

import * as React from 'react';
import { ArrowUp } from 'lucide-react';

import { cn } from '@/lib/utils';

/** Shown once the page has scrolled this many screen heights. */
const SCREENS = 2;

/**
 * 44px round "Back to top" button for long listing pages: bottom-right, and above the
 * Sort | Filter bar on mobile. Smooth scroll, instant under reduced motion. Focus moves to
 * <main> so keyboard users continue from the top.
 */
export function BackToTop() {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setVisible(window.scrollY > window.innerHeight * SCREENS);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const toTop = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
    document.getElementById('main')?.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Back to top"
      aria-hidden={!visible || undefined}
      tabIndex={visible ? 0 : -1}
      className={cn(
        'fixed right-4 z-(--z-toolbar) grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-brown shadow-menu',
        'bottom-[calc(57px+env(safe-area-inset-bottom)+12px)] md:right-6 md:bottom-6',
        'transition-[opacity,translate,background-color] duration-(--duration-base) ease-luxe hover:bg-sand',
        visible ? 'opacity-100' : 'pointer-events-none translate-y-2 opacity-0',
      )}
    >
      <ArrowUp className="size-5" strokeWidth={1.4} aria-hidden />
    </button>
  );
}
