'use client';

import * as React from 'react';

import { useBottomUi } from '@/lib/bottom-ui';
import { cn } from '@/lib/utils';

/*
 * The one fixed bottom bar on mobile: tab bar, listing Sort | Filter, product buy bar, bag
 * checkout bar and order actions. Same frame everywhere (white, gold-soft top border,
 * shadow-bar, above the safe area, hidden from md) and it publishes its height as
 * --bottom-ui-height so toasts and the consent bar sit above it.
 */

/** Padding for bars holding buttons; "flush" bars (tab bar, Sort | Filter) fill edge to edge. */
const LAYOUT = {
  actions: 'px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+10px)]',
  flush: 'pb-[env(safe-area-inset-bottom)]',
};

type BottomBarProps = {
  as?: 'div' | 'nav';
  layout?: keyof typeof LAYOUT;
  /** False while the bar is slid out of view (the buy bar): nothing needs to clear it. */
  shown?: boolean;
  className?: string;
  children: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLElement>, 'className' | 'children'>;

export function BottomBar({
  as: Tag = 'div',
  layout = 'actions',
  shown = true,
  className,
  children,
  ...props
}: BottomBarProps) {
  const ref = useBottomUi(shown);
  return (
    <Tag
      ref={ref}
      {...props}
      className={cn(
        'fixed inset-x-0 bottom-0 z-(--z-tabbar) border-t border-gold-soft bg-white shadow-bar md:hidden',
        LAYOUT[layout],
        className,
      )}
    >
      {children}
    </Tag>
  );
}
