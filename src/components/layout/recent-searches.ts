'use client';

import { useSyncExternalStore } from 'react';

/* Recent searches in localStorage (max 6), readable from any component. */

const KEY = 'kaushals:recent-searches';
const CHANGE_EVENT = 'kaushals:recent-searches-change';
const MAX = 6;
const EMPTY: string[] = [];

let cachedRaw: string | null = null;
let cachedList: string[] = EMPTY;

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  // useSyncExternalStore needs a stable snapshot: re-parse only when the string changes.
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cachedList = Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string').slice(0, MAX)
      : EMPTY;
  } catch {
    cachedList = EMPTY;
  }
  return cachedList;
}

function write(list: string[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage blocked: recent searches are a nicety, ignore.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function useRecentSearches(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function addRecentSearch(query: string) {
  const q = query.trim();
  if (!q) return;
  const rest = read().filter((item) => item.toLowerCase() !== q.toLowerCase());
  write([q, ...rest].slice(0, MAX));
}

export function clearRecentSearches() {
  write([]);
}
