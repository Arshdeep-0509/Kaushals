'use server';

import { backInStockSchema } from '@/lib/schemas';

export type BackInStockResult = { ok: true } | { ok: false; error: string };

/**
 * "Notify me" for a sold-out size (stub). Validates with zod and succeeds after a short
 * wait. A back-in-stock app (Klaviyo, Shopify Flow) will receive these later.
 */
export async function requestBackInStock(
  handle: string,
  variantId: string,
  email: string,
): Promise<BackInStockResult> {
  const parsed = backInStockSchema.safeParse({ handle, variantId, email });
  if (!parsed.success) {
    const emailIssue = parsed.error.issues.find((issue) => issue.path[0] === 'email');
    return {
      ok: false,
      error: emailIssue?.message ?? 'Something went wrong. Please try again.',
    };
  }
  await new Promise((resolve) => setTimeout(resolve, 400));
  return { ok: true };
}
