import type { CartLine, CartLinePreview } from '@/lib/cart/types';
import type { ProductCardData } from '@/lib/types';
import { parseConsent, readConsentCookie } from '@/lib/consent';

/*
 * Analytics event layer, vendor-neutral. track() pushes GA4-shaped events to
 * window.dataLayer, and ONLY while the visitor has allowed analytics cookies (the consent
 * banner, components/layout/consent.tsx), read from its cookie on every call. Nothing is
 * queued while consent is off: those events are simply not sent.
 *
 * Vendors (GA4 through gtag / GTM, Meta Pixel) read window.dataLayer; their scripts load from
 * components/analytics/vendor-scripts.tsx, after consent. Until they exist, the debug overlay
 * (?debug=analytics) shows what would be sent.
 */

export const CURRENCY = 'INR';

/** GA4 ecommerce item. */
export type AnalyticsItem = {
  item_id: string;
  item_name?: string;
  item_category?: string;
  item_variant?: string;
  price?: number;
  quantity?: number;
  currency?: typeof CURRENCY;
  index?: number;
  item_list_id?: string;
  item_list_name?: string;
};

type List = { item_list_id: string; item_list_name: string };
type Commerce = { currency: typeof CURRENCY; value: number; items: AnalyticsItem[] };

export type AnalyticsEvents = {
  page_view: { page_path: string; page_title: string; page_location: string };
  view_item_list: List & { items: AnalyticsItem[] };
  select_item: List & { items: AnalyticsItem[] };
  view_item: Commerce;
  add_to_cart: Commerce;
  remove_from_cart: Commerce;
  view_cart: Commerce;
  begin_checkout: Commerce;
  add_to_wishlist: Commerce;
  search: { search_term: string };
  login: { method: string };
  sign_up: { method: string };
  generate_lead: { lead_source: 'contact' | 'newsletter'; topic?: string };
  /** Custom: a listing filter was applied. */
  filter_applied: { group: string; value: string; item_list_id: string };
};

export type AnalyticsEventName = keyof AnalyticsEvents;

/** GA4 recommended ecommerce events: sent under `ecommerce`, after clearing the last one. */
const ECOMMERCE = new Set<AnalyticsEventName>([
  'view_item_list',
  'select_item',
  'view_item',
  'add_to_cart',
  'remove_from_cart',
  'view_cart',
  'begin_checkout',
  'add_to_wishlist',
]);

export type TrackedEvent = { event: AnalyticsEventName; payload: object; at: number };

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

const state = {
  recent: [] as TrackedEvent[],
  listeners: new Set<() => void>(),
  cookie: { raw: undefined as string | undefined, analytics: false },
};

const RECENT_MAX = 50;

/**
 * Analytics consent, read from the consent cookie on every call (cached per value), so an
 * event fired during the first render's effects is judged by the stored choice, not by
 * whether some provider has caught up yet.
 */
export function isAnalyticsEnabled(): boolean {
  if (typeof document === 'undefined') return false;
  const raw = readConsentCookie(document.cookie);
  if (raw !== state.cookie.raw) {
    state.cookie = { raw, analytics: parseConsent(raw)?.analytics === true };
  }
  return state.cookie.analytics;
}

/** Called by <AnalyticsBridge> when the consent choice changes (for the debug overlay). */
export function notifyConsentChanged() {
  state.listeners.forEach((listener) => listener());
}

/** Sends one event, if analytics consent is on. Safe to call anywhere on the client. */
export function track<E extends AnalyticsEventName>(event: E, payload: AnalyticsEvents[E]) {
  if (typeof window === 'undefined' || !isAnalyticsEnabled()) return;
  const dataLayer = (window.dataLayer ??= []);
  if (ECOMMERCE.has(event)) {
    dataLayer.push({ ecommerce: null });
    dataLayer.push({ event, ecommerce: payload });
  } else {
    dataLayer.push({ event, ...payload });
  }
  state.recent = [{ event, payload, at: Date.now() }, ...state.recent].slice(0, RECENT_MAX);
  state.listeners.forEach((listener) => listener());
}

/** For the debug overlay. */
export function subscribeAnalytics(listener: () => void) {
  state.listeners.add(listener);
  return () => state.listeners.delete(listener);
}

export function recentEvents(): TrackedEvent[] {
  return state.recent;
}

/* --------------------------------------------------------------- Item helpers */

const round = (n: number) => Math.round(n * 100) / 100;

export function commerce(items: AnalyticsItem[]): Commerce {
  return {
    currency: CURRENCY,
    value: round(items.reduce((sum, i) => sum + (i.price ?? 0) * (i.quantity ?? 1), 0)),
    items,
  };
}

export function itemFromCard(card: ProductCardData, index?: number, list?: List): AnalyticsItem {
  return {
    item_id: card.handle,
    item_name: card.title,
    item_category: card.productType,
    price: card.price.amount,
    quantity: 1,
    currency: CURRENCY,
    ...(index !== undefined && { index }),
    ...list,
  };
}

/** A bag line, or a line about to be added (its preview). */
export function itemFromMerchandise(
  merchandise: Pick<
    CartLinePreview,
    'productHandle' | 'title' | 'productType' | 'colour' | 'size' | 'price'
  >,
  quantity: number,
): AnalyticsItem {
  return {
    item_id: merchandise.productHandle,
    item_name: merchandise.title,
    item_category: merchandise.productType,
    item_variant: [merchandise.colour, merchandise.size].filter(Boolean).join(' / '),
    price: merchandise.price.amount,
    quantity,
    currency: CURRENCY,
  };
}

export function itemsFromLines(lines: CartLine[]): AnalyticsItem[] {
  return lines.map((line) => itemFromMerchandise(line.merchandise, line.quantity));
}
