'use client';

import * as React from 'react';
import { X } from 'lucide-react';

import { isAnalyticsEnabled, recentEvents, subscribeAnalytics } from '@/lib/analytics';

/*
 * Development / preview aid: ?debug=analytics opens a panel listing the latest events
 * (newest first) and whether analytics consent is on; ?debug=off closes it. The choice
 * lasts for the tab (sessionStorage). Never shown on the live store (see Providers).
 */

const KEY = 'kaushals:debug-analytics';

function useDebugOpen(): [boolean, () => void] {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const read = () => {
      const param = new URLSearchParams(window.location.search).get('debug');
      if (param === 'analytics') sessionStorage.setItem(KEY, '1');
      if (param === 'off') sessionStorage.removeItem(KEY);
      setOpen(sessionStorage.getItem(KEY) === '1');
    };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);
  const close = () => {
    sessionStorage.removeItem(KEY);
    setOpen(false);
  };
  return [open, close];
}

const summary = (payload: object): string => {
  const record = payload as Record<string, unknown>;
  const items = Array.isArray(record.items) ? (record.items as { item_id: string }[]) : null;
  const rest = Object.entries(record)
    .filter(([key]) => key !== 'items' && key !== 'currency' && key !== 'page_location')
    .map(([key, value]) => `${key}: ${String(value)}`);
  if (items) rest.push(`items: ${items.map((i) => i.item_id).join(', ')}`);
  return rest.join(' · ');
};

export function AnalyticsDebug() {
  const [open, close] = useDebugOpen();
  const events = React.useSyncExternalStore(subscribeAnalytics, recentEvents, () => []);
  const enabled = React.useSyncExternalStore(subscribeAnalytics, isAnalyticsEnabled, () => false);
  if (!open) return null;

  return (
    <aside
      aria-label="Analytics debug"
      data-analytics-debug=""
      className="fixed top-2 right-2 z-(--z-toast) flex max-h-[60vh] w-[min(380px,calc(100vw-16px))] flex-col border border-brown bg-white text-12 text-brown shadow-toast print:hidden"
    >
      <header className="flex items-center justify-between gap-3 border-b border-gold-soft px-3 py-2">
        <p className="font-medium">
          Analytics · {enabled ? 'consent on' : 'consent off — nothing is sent'}
        </p>
        <button
          type="button"
          onClick={close}
          aria-label="Close analytics debug"
          className="grid size-8 cursor-pointer place-items-center"
        >
          <X className="size-4" strokeWidth={1.4} aria-hidden />
        </button>
      </header>
      <ol className="overflow-y-auto" aria-label="Recent events">
        {events.length === 0 ? <li className="px-3 py-2 text-brown-soft">No events yet.</li> : null}
        {events.map((e, i) => (
          <li
            key={`${e.at}-${i}`}
            data-event={e.event}
            className="border-b border-sand px-3 py-1.5 last:border-b-0"
          >
            <span className="font-medium">{e.event}</span>{' '}
            <span className="break-words text-brown-soft">{summary(e.payload)}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}
