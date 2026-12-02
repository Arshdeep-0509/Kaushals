'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';

const CLAMP = {
  2: 'max-md:line-clamp-2',
  3: 'max-md:line-clamp-3',
} as const;

type ExpandableTextProps = {
  children: React.ReactNode;
  /** Lines shown on mobile before "Read more". md and up always show everything. */
  lines?: keyof typeof CLAMP;
  className?: string;
};

/**
 * Text clamped on mobile with a "Read more" toggle. The toggle only appears when the text
 * actually overflows the clamp (measured with a ResizeObserver, so it follows resizes).
 */
export function ExpandableText({ children, lines = 2, className }: ExpandableTextProps) {
  const [open, setOpen] = React.useState(false);
  const [overflows, setOverflows] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const id = React.useId();

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setOverflows(el.scrollHeight > el.clientHeight + 1);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div>
      <div id={id} ref={ref} className={cn(className, !open && CLAMP[lines])}>
        {children}
      </div>
      {overflows || open ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-11 cursor-pointer items-center text-[13px] font-medium text-brown underline decoration-gold underline-offset-4 md:hidden"
        >
          {open ? 'Read less' : 'Read more'}
        </button>
      ) : null}
    </div>
  );
}
