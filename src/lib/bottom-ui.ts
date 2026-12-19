'use client';

import * as React from 'react';

/*
 * --bottom-ui-height on <html>: the height of the tallest fixed bar at the bottom of the
 * viewport (mobile tab bar, product buy bar, bag checkout bar, listing filter bar, order
 * actions). Toasts and the consent bar sit above it. Each bar registers itself with
 * useBottomUi(); a ResizeObserver keeps the value right when a bar hides (display: none
 * measures 0), wraps or changes size, and it drops back to 0px when none is mounted.
 */

const heights = new Map<Element, number>();
/** Bars that are mounted but slid out of view (the product buy bar). */
const away = new Set<Element>();
let observer: ResizeObserver | null = null;

function publish() {
  const tallest = Math.max(0, ...[...heights].map(([node, h]) => (away.has(node) ? 0 : h)));
  document.documentElement.style.setProperty('--bottom-ui-height', `${Math.ceil(tallest)}px`);
}

function getObserver(): ResizeObserver {
  observer ??= new ResizeObserver((entries) => {
    for (const entry of entries) {
      if (heights.has(entry.target)) {
        heights.set(entry.target, entry.borderBoxSize[0]?.blockSize ?? 0);
      }
    }
    publish();
  });
  return observer;
}

/**
 * Ref callback for a fixed bottom bar. Pass shown=false while the bar is translated out of
 * view (it still has a size, but nothing needs to clear it).
 */
export function useBottomUi(shown = true): React.RefCallback<HTMLElement> {
  const nodeRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    if (shown) away.delete(node);
    else away.add(node);
    publish();
  }, [shown]);

  return React.useCallback((node: HTMLElement | null) => {
    if (!node) return;
    nodeRef.current = node;
    heights.set(node, node.getBoundingClientRect().height);
    getObserver().observe(node);
    publish();
    return () => {
      heights.delete(node);
      away.delete(node);
      nodeRef.current = null;
      getObserver().unobserve(node);
      publish();
    };
  }, []);
}
