import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';

import { env } from '@/lib/env';
import { tagsForTopic, verifyShopifyHmac } from '@/lib/webhooks';

/*
 * Shopify webhook endpoint: verifies X-Shopify-Hmac-Sha256 with SHOPIFY_REVALIDATION_SECRET
 * and expires the cache tags for the topic (lib/webhooks.ts). Stale data is served while
 * the fresh copy renders ('max'), so a burst of webhooks never takes pages down.
 */
export async function POST(request: NextRequest) {
  const secret = env.SHOPIFY_REVALIDATION_SECRET;
  if (!secret) {
    return NextResponse.json({ ok: false, error: 'Not configured' }, { status: 503 });
  }

  const raw = await request.text();
  if (!verifyShopifyHmac(raw, request.headers.get('x-shopify-hmac-sha256'), secret)) {
    return NextResponse.json({ ok: false, error: 'Invalid signature' }, { status: 401 });
  }

  let payload: unknown = null;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const tags = tagsForTopic(request.headers.get('x-shopify-topic'), payload);
  for (const tag of tags) revalidateTag(tag, 'max');
  // Shopify retries on anything but 2xx: unknown topics are acknowledged, not refused.
  return NextResponse.json({ ok: true, revalidated: tags });
}

export function GET() {
  return NextResponse.json({ ok: true, configured: Boolean(env.SHOPIFY_REVALIDATION_SECRET) });
}
