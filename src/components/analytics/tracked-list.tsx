'use client';

import * as React from 'react';

import { itemFromCard, track } from '@/lib/analytics';
import type { ProductCardData } from '@/lib/types';

/*
 * A product list for analytics (listing results, search results, home rails,
 * recommendations): view_item_list once, the first time the list is on screen, and the
 * list's identity for select_item when one of its cards is opened (ProductCard reads it).
 */

type ListInfo = { item_list_id: string; item_list_name: string; products: ProductCardData[] };

const ItemListContext = React.createContext<ListInfo | null>(null);

/** The list a card sits in, if any. */
export function useItemList() {
  return React.use(ItemListContext);
}

export function TrackedList({
  id,
  name,
  products,
  className,
  children,
}: {
  id: string;
  name: string;
  products: ProductCardData[];
  className?: string;
  children: React.ReactNode;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = React.useRef(false);
  const latest = React.useRef(products);
  React.useEffect(() => {
    latest.current = products;
  }, [products]);

  React.useEffect(() => {
    const node = ref.current;
    if (!node || seen.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || seen.current) return;
        seen.current = true;
        observer.disconnect();
        const list = { item_list_id: id, item_list_name: name };
        track('view_item_list', {
          ...list,
          items: latest.current.map((card, index) => itemFromCard(card, index, list)),
        });
      },
      // Any part on screen: a long grid is never a quarter visible.
      { threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [id, name]);

  const value = React.useMemo(
    () => ({ item_list_id: id, item_list_name: name, products }),
    [id, name, products],
  );

  return (
    <ItemListContext value={value}>
      <div ref={ref} className={className}>
        {children}
      </div>
    </ItemListContext>
  );
}
