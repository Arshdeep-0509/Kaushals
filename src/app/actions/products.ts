'use server';

import { getCardsByHandles } from '@/lib/data';
import type { ProductCardData } from '@/lib/types';

const HANDLE = /^[a-z0-9-]{1,120}$/;
const MAX = 12;

/**
 * Cards for handles the browser holds (recently viewed in localStorage). Untrusted input:
 * keeps only well-formed handles, at most 12, then asks the data layer.
 */
export async function getCardsForHandles(handles: unknown): Promise<ProductCardData[]> {
  if (!Array.isArray(handles)) return [];
  const clean = handles
    .filter((h): h is string => typeof h === 'string' && HANDLE.test(h))
    .slice(0, MAX);
  return clean.length ? getCardsByHandles(clean) : [];
}
