import { NextResponse } from 'next/server';

/*
 * Shopify webhook endpoint (stub). Later: verify the HMAC header with
 * SHOPIFY_REVALIDATION_SECRET, then revalidateTag() the CACHE_TAGS from '@/lib/data'
 * that match the webhook topic (products/*, collections/*).
 */
export async function POST() {
  return NextResponse.json({ ok: true, revalidated: false, stub: true });
}

export async function GET() {
  return NextResponse.json({ ok: true, stub: true });
}
