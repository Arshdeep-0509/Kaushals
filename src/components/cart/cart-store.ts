'use client';

import * as React from 'react';

import { useMounted } from '@/hooks/use-mounted';
import type { Image, Money } from '@/lib/types';

/*
 * Temporary client cart (React context + useReducer, persisted to localStorage).
 * The Shopify Cart API replaces the internals later; keep this public API stable:
 *   lines, count, subtotal, addLine, updateQty, removeLine
 */

export type CartLine = {
  /** Stable line key. Shopify: the merchandise (variant) id. */
  id: string;
  handle: string;
  title: string;
  productType: string;
  /** Human variant label, e.g. "Ivory · M". */
  variantTitle: string;
  size: string;
  colour?: string;
  image: Image | null;
  price: Money;
  compareAtPrice: Money | null;
  quantity: number;
};

export type AddLineInput = Omit<CartLine, 'id' | 'quantity'> & { id?: string; quantity?: number };

type CartState = { lines: CartLine[]; hydrated: boolean };

type CartAction =
  | { type: 'hydrate'; lines: CartLine[] }
  | { type: 'add'; line: CartLine }
  | { type: 'update'; id: string; quantity: number }
  | { type: 'remove'; id: string };

export const MAX_LINE_QUANTITY = 10;
const STORAGE_KEY = 'kaushals:cart:v1';

const clampQty = (qty: number) => Math.max(1, Math.min(MAX_LINE_QUANTITY, Math.round(qty)));

function reducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'hydrate':
      // Keep anything added before hydration finished.
      return { hydrated: true, lines: state.lines.length ? state.lines : action.lines };
    case 'add': {
      const existing = state.lines.find((l) => l.id === action.line.id);
      if (existing) {
        return {
          ...state,
          lines: state.lines.map((l) =>
            l.id === action.line.id
              ? { ...l, quantity: clampQty(l.quantity + action.line.quantity) }
              : l,
          ),
        };
      }
      return { ...state, lines: [...state.lines, action.line] };
    }
    case 'update':
      if (action.quantity <= 0) {
        return { ...state, lines: state.lines.filter((l) => l.id !== action.id) };
      }
      return {
        ...state,
        lines: state.lines.map((l) =>
          l.id === action.id ? { ...l, quantity: clampQty(action.quantity) } : l,
        ),
      };
    case 'remove':
      return { ...state, lines: state.lines.filter((l) => l.id !== action.id) };
  }
}

function readStorage(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CartLine[]) : [];
  } catch {
    return [];
  }
}

function writeStorage(lines: CartLine[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Storage full or blocked (private mode): the cart still works for this visit.
  }
}

export type CartContextValue = {
  lines: CartLine[];
  /** Total units. */
  count: number;
  subtotal: Money;
  /** False until saved lines are loaded, so badges do not flash 0 → n. */
  hydrated: boolean;
  addLine: (input: AddLineInput) => void;
  updateQty: (id: string, quantity: number) => void;
  removeLine: (id: string) => void;
};

const CartContext = React.createContext<CartContextValue | null>(null);

/** Builds the line key for a product + size (+ colour) until real variant ids exist. */
export function lineId(handle: string, size: string, colour?: string) {
  return [handle, colour, size].filter(Boolean).join('::');
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = React.useReducer(reducer, { lines: [], hydrated: false });

  React.useEffect(() => {
    dispatch({ type: 'hydrate', lines: readStorage() });
  }, []);

  React.useEffect(() => {
    if (state.hydrated) writeStorage(state.lines);
  }, [state.hydrated, state.lines]);

  const value = React.useMemo<CartContextValue>(() => {
    const count = state.lines.reduce((sum, l) => sum + l.quantity, 0);
    const subtotal = state.lines.reduce((sum, l) => sum + l.price.amount * l.quantity, 0);
    return {
      lines: state.lines,
      count,
      subtotal: { amount: subtotal, currencyCode: 'INR' },
      hydrated: state.hydrated,
      addLine: ({ id, quantity = 1, ...line }) =>
        dispatch({
          type: 'add',
          line: {
            ...line,
            id: id ?? lineId(line.handle, line.size, line.colour),
            quantity: clampQty(quantity),
          },
        }),
      updateQty: (lineKey, quantity) => dispatch({ type: 'update', id: lineKey, quantity }),
      removeLine: (lineKey) => dispatch({ type: 'remove', id: lineKey }),
    };
  }, [state]);

  return React.createElement(CartContext.Provider, { value }, children);
}

/**
 * Item count for badges and labels. Returns 0 during a component's own hydration pass (as the
 * server rendered it), then the saved count. Needed because chrome inside <Suspense> can
 * hydrate after the cart has already loaded from localStorage.
 */
export function useCartCount(): number {
  const { count, hydrated } = useCart();
  const mounted = useMounted();
  return mounted && hydrated ? count : 0;
}

export function useCart(): CartContextValue {
  const context = React.useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside <CartProvider>');
  return context;
}
