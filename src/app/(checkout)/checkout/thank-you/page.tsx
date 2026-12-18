import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { CircleCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { includedTax } from '@/lib/cart/math';
import { readOrder } from '@/lib/cart/order';
import { ROUTES } from '@/lib/constants';
import { env } from '@/lib/env';
import { formatINR } from '@/lib/utils';
import { buildMetadata } from '@/lib/seo';

/*
 * Thank-you PREVIEW (USE_MOCK_DATA only). In production this is Shopify's order status page,
 * branded in Shopify admin to match the tokens (ivory background, brown buttons, gold accents,
 * Playfair Display headings, Jost body). Values: docs/SHOPIFY_CHECKOUT_BRANDING.md.
 */

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Order confirmed',
    description: 'Thank you for your order.',
    path: ROUTES.thankYou,
    noindex: true,
  });
}

const card = 'flex flex-col gap-3 border border-gold-soft bg-white p-5 md:p-6';
const cardTitle = 'text-xs font-medium tracking-[0.2em] uppercase';

async function ThankYou({
  searchParams,
}: {
  searchParams: PageProps<'/checkout/thank-you'>['searchParams'];
}) {
  const { order: raw } = await searchParams;
  const order = await readOrder(Array.isArray(raw) ? raw[0] : raw);
  if (!order) redirect(ROUTES.home);

  const { address, cost } = order;
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-5 pt-10 pb-16 md:px-8 md:pt-14 lg:flex-row lg:items-start lg:gap-12 lg:px-12 lg:pb-24">
      <div className="flex flex-col gap-6 lg:flex-[3_1_0%]">
        <div className="flex flex-col items-start gap-3">
          <CircleCheck className="size-12 text-gold" strokeWidth={1.2} aria-hidden />
          <h1 className="font-display text-30 leading-tight text-brown md:text-36">
            Thank you, {order.firstName}
          </h1>
          <p className="text-15">
            Order <strong className="font-medium">#{order.number}</strong> is confirmed.
          </p>
          <p className="text-sm text-brown-soft">
            Estimated delivery in [X–Y] business days. We’ll send updates to{' '}
            {order.email ?? `+91 ${order.phone}`}.
          </p>
        </div>

        <section aria-labelledby="ty-address" className={card}>
          <h2 id="ty-address" className={cardTitle}>
            Delivery address
          </h2>
          <address className="text-15 leading-relaxed not-italic">
            {address.name}
            <br />
            {address.address1}
            {address.address2 ? (
              <>
                <br />
                {address.address2}
              </>
            ) : null}
            <br />
            {address.city}, {address.state} {address.pin}
            <br />
            {address.country}
          </address>
          <p className="text-sm text-brown-soft">
            Payment: {order.payment === 'cod' ? 'Cash on delivery' : '[Payment provider]'}
          </p>
        </section>

        <div className="flex flex-col gap-2.5 md:flex-row md:gap-3">
          <Button asChild className="h-13 md:px-8">
            <Link href={ROUTES.shop}>Continue shopping</Link>
          </Button>
          <Button asChild variant="outline" className="h-13 md:px-8">
            <Link href={ROUTES.order(order.id)}>View order</Link>
          </Button>
        </div>
      </div>

      <section aria-labelledby="ty-summary" className={`${card} lg:flex-[2_1_0%]`}>
        <h2 id="ty-summary" className={cardTitle}>
          Order summary
        </h2>
        <ul className="flex flex-col gap-3">
          {order.lines.map((line) => (
            <li
              key={`${line.productHandle}-${line.colour}-${line.size}`}
              className="flex justify-between gap-4 text-sm"
            >
              <span>
                {line.title}
                <span className="block text-xs text-brown-soft">
                  {line.colour} · {line.size} · Qty {line.quantity}
                </span>
              </span>
              <span className="tabular-nums">{formatINR(line.price.amount * line.quantity)}</span>
            </li>
          ))}
          {order.moreLines > 0 ? (
            <li className="text-xs text-brown-soft">and {order.moreLines} more</li>
          ) : null}
        </ul>
        <dl className="flex flex-col gap-2 border-t border-gold-soft pt-3 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatINR(cost.subtotal.amount)}</dd>
          </div>
          {cost.discountTotal.amount > 0 ? (
            <div className="flex justify-between text-success">
              <dt>Discount</dt>
              <dd>− {formatINR(cost.discountTotal.amount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd>Free</dd>
          </div>
          <div className="flex justify-between text-lg font-medium">
            <dt>Total</dt>
            <dd>{formatINR(cost.total.amount)}</dd>
          </div>
        </dl>
        <p className="-mt-1 text-xs text-brown-soft">
          Including {formatINR(includedTax(cost.total.amount))} in taxes
        </p>
      </section>
    </div>
  );
}

export default function ThankYouPage({ searchParams }: PageProps<'/checkout/thank-you'>) {
  if (!env.USE_MOCK_DATA) notFound();
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-10 h-96 max-w-[1200px]" />}>
      <ThankYou searchParams={searchParams} />
    </Suspense>
  );
}
