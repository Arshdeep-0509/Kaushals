import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

import { ImagePlaceholder } from '@/components/common/image-placeholder';
import { OwnMobileHeader } from '@/components/layout/own-mobile-header';
import { Button } from '@/components/ui/button';
import { formatDate, itemsLabel } from '@/lib/account/format';
import type { Order, OrderLine } from '@/lib/account/types';
import { ROUTES } from '@/lib/constants';
import { slugify } from '@/lib/listing/facets';
import { cn, formatINR } from '@/lib/utils';

import { accountCard, AddressLines } from './account-parts';
import { BuyAgain } from './buy-again';
import { OrderTracker } from './order-tracker';
import { StatusPill } from './status-pill';
import { BottomBar } from '@/components/layout/bottom-bar';
import { OfflineBanner } from '@/components/layout/offline-banner';

const lineLink =
  'inline-flex min-h-11 cursor-pointer items-center text-[13px] text-brown underline decoration-gold underline-offset-4 hover:text-ink lg:text-sm';
const cardTitle = 'text-xs font-medium tracking-[0.2em] uppercase';
const sideCard = cn(accountCard, 'p-[18px] text-brown md:p-[22px] lg:p-6');

/**
 * Frame of the order page: no sidebar or tabs (as on the artboards), but its own back link
 * on md+ and a 56px title bar in place of the site header on mobile.
 */
export function OrderFrame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <OwnMobileHeader />
      <div className="sticky top-0 z-(--z-header) grid h-14 grid-cols-[44px_1fr_44px] items-center border-b border-gold-soft bg-white px-1.5 md:hidden">
        <Link
          href={ROUTES.orders}
          aria-label="All orders"
          className="grid size-11 place-items-center text-brown"
        >
          <ChevronLeft className="size-[22px]" strokeWidth={1.4} aria-hidden />
        </Link>
        <h1 className="truncate text-center font-display text-[19px] text-brown">{title}</h1>
        <OfflineBanner />
      </div>
      <div className="container-site pt-5 pb-8 md:pt-8 md:pb-16 lg:max-w-[1200px] lg:pt-10 lg:pb-24">
        <Link
          href={ROUTES.orders}
          className="-ml-1 hidden min-h-11 items-center gap-1.5 text-sm text-brown hover:text-ink md:inline-flex"
        >
          <ChevronLeft className="size-[18px]" strokeWidth={1.4} aria-hidden />
          All orders
        </Link>
        {children}
      </div>
    </>
  );
}

function Line({ line, returnable }: { line: OrderLine; returnable: boolean }) {
  const href = `${ROUTES.product(line.productHandle)}?colour=${slugify(line.colour)}`;
  const price = (
    <span className="text-[15px] font-medium whitespace-nowrap lg:text-base">
      {formatINR(line.price.amount * line.quantity)}
    </span>
  );
  const photo = { ratio: '3/4', label: '3:4', decorative: true } as const;
  return (
    <li className="flex gap-3.5 border-b border-gold-soft py-4 text-brown md:gap-4 md:py-[18px] lg:gap-5 lg:py-[22px]">
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden
        className="w-19 shrink-0 md:w-[90px] lg:w-[110px]"
      >
        {line.image ? (
          <ImagePlaceholder
            {...photo}
            image={line.image}
            sizes="(min-width: 1024px) 110px, 90px"
            className="[&_svg]:hidden"
          />
        ) : (
          <ImagePlaceholder {...photo} className="[&_svg]:hidden" />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1 lg:gap-1.5">
        {line.productType ? (
          <span className="text-[11px] tracking-[0.2em] text-brown-soft uppercase max-md:hidden">
            {line.productType}
          </span>
        ) : null}
        <h3 className="font-display text-base leading-snug md:text-lg lg:text-xl">
          <Link href={href} className="hover:text-ink">
            {line.title}
          </Link>
        </h3>
        <p className="text-[13px] text-brown-soft lg:text-sm">
          {line.colour} / {line.size} · Qty {line.quantity}
        </p>
        <span className="md:hidden">{price}</span>
        <div className="mt-auto flex flex-wrap gap-x-5">
          <BuyAgain line={line} className={lineLink} />
          {returnable ? (
            <Link href={ROUTES.page('returns')} className={cn(lineLink, 'max-lg:hidden')}>
              Return or exchange
            </Link>
          ) : null}
        </div>
      </div>
      <span className="max-md:hidden">{price}</span>
    </li>
  );
}

function PaymentSummary({ order, children }: { order: Order; children?: React.ReactNode }) {
  return (
    <section aria-labelledby="order-payment" className={cn(sideCard, 'flex flex-col gap-2.5')}>
      <h2 id="order-payment" className={cardTitle}>
        Payment summary
      </h2>
      <dl className="flex flex-col gap-2.5 text-[15px] [&>div]:flex [&>div]:justify-between [&>div]:gap-4">
        <div>
          <dt>Subtotal</dt>
          <dd>{formatINR(order.subtotal.amount)}</dd>
        </div>
        {order.discount.amount > 0 ? (
          <div className="text-success">
            <dt>Discount</dt>
            <dd>− {formatINR(order.discount.amount)}</dd>
          </div>
        ) : null}
        <div>
          <dt>Shipping</dt>
          <dd>{order.shipping.amount ? formatINR(order.shipping.amount) : 'Free'}</dd>
        </div>
        <div className="border-t border-gold-soft pt-2.5 font-medium lg:text-[17px]">
          <dt>Total</dt>
          <dd>{formatINR(order.total.amount)}</dd>
        </div>
      </dl>
      <p className="text-[13px] text-brown-soft">
        {order.financialStatus === 'Pending'
          ? `To pay: ${order.paymentMethod.toLowerCase()}`
          : `Paid via ${order.paymentMethod}`}
      </p>
      {children}
    </section>
  );
}

/** Everything about one order, per the three Order detail artboards. */
export function OrderDetail({ order }: { order: Order }) {
  const helpHref = `${ROUTES.contact}?order=${order.number}`;
  const returnsHref = ROUTES.page('returns');
  const invoice = { href: ROUTES.invoice(order.id), target: '_blank', rel: 'noopener' };
  const newTab = <span className="sr-only"> (opens in a new tab)</span>;
  const returnable = !['Cancelled', 'Returned'].includes(order.fulfillmentStatus);
  const tabletAction = 'h-[52px] flex-1 px-2 text-[13px] font-medium tracking-[0.14em] uppercase';

  return (
    <OrderFrame title={`Order #${order.number}`}>
      <div className="flex flex-col gap-6 md:mt-3 md:gap-7 lg:gap-8">
        <div className="flex items-center justify-between gap-4 md:items-end">
          <div className="min-w-0">
            {/* Mobile: the h1 is in the title bar. */}
            <h1 className="hidden font-display text-4xl leading-tight text-brown md:block lg:text-[44px]">
              Order #{order.number}
            </h1>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-brown-soft md:mt-1 md:text-sm lg:text-[15px]">
              <span>
                Placed <span className="max-md:hidden">on </span>
                {formatDate(order.processedAt)} · {itemsLabel(order.itemCount)}
              </span>
              <StatusPill
                status={order.fulfillmentStatus}
                className="hidden self-center lg:inline-block"
              />
            </p>
          </div>
          <StatusPill
            status={order.fulfillmentStatus}
            className="self-center text-xs md:self-end md:text-[13px] lg:hidden"
          />
          <div className="hidden shrink-0 gap-3 lg:flex">
            <Button asChild variant="outline" className="h-12 px-[22px]">
              <a {...invoice}>Download invoice{newTab}</a>
            </Button>
            <Button asChild className="h-12 px-[22px]">
              <Link href={helpHref}>Need help?</Link>
            </Button>
          </div>
        </div>

        <OrderTracker order={order} />

        <div className="flex flex-col gap-6 md:gap-7 lg:flex-row lg:items-start lg:gap-10">
          <section aria-labelledby="order-items" className="min-w-0 lg:flex-[999_1_520px]">
            <h2
              id="order-items"
              className="font-display text-[22px] text-brown md:text-2xl lg:text-[26px]"
            >
              Items
            </h2>
            <ul>
              {order.lines.map((line) => (
                <Line key={line.id} line={line} returnable={returnable} />
              ))}
            </ul>
            {order.itemCount > order.lines.reduce((sum, l) => sum + l.quantity, 0) ? (
              <p className="pt-3 text-sm text-brown-soft">
                and more: see your invoice or contact us for the full list.
              </p>
            ) : null}
          </section>

          <div className="grid gap-6 md:grid-cols-2 md:gap-4 lg:w-full lg:max-w-[400px] lg:flex-[1_1_320px] lg:grid-cols-1">
            <section
              aria-labelledby="order-address"
              className={cn(sideCard, 'flex flex-col gap-2.5')}
            >
              <h2 id="order-address" className={cardTitle}>
                Delivery address
              </h2>
              <AddressLines address={order.shippingAddress} />
            </section>
            <PaymentSummary order={order}>
              <a
                {...invoice}
                className="inline-flex min-h-11 items-center self-start text-sm underline decoration-gold underline-offset-4 md:hidden"
              >
                Download invoice{newTab}
              </a>
            </PaymentSummary>
          </div>
        </div>

        {/* Tablet: a row of actions. */}
        <div className="hidden gap-3 md:flex lg:hidden">
          {returnable ? (
            <Button asChild variant="outline" className={tabletAction}>
              <Link href={returnsHref}>Return or exchange</Link>
            </Button>
          ) : null}
          <Button asChild variant="outline" className={tabletAction}>
            <Link href={helpHref}>Need help?</Link>
          </Button>
          <Button asChild variant="outline" className={tabletAction}>
            <a {...invoice}>Download invoice{newTab}</a>
          </Button>
        </div>
      </div>

      {/* Mobile: fixed actions in place of the tab bar (hidden on this route). */}
      <BottomBar className="fixed inset-x-0 bottom-0 z-(--z-tabbar) flex gap-2.5 border-t border-gold-soft bg-white px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+10px)] shadow-bar md:hidden">
        {returnable ? (
          <Button
            asChild
            variant="outline"
            className="h-[50px] flex-1 px-2 text-xs font-medium tracking-[0.14em] uppercase"
          >
            <Link href={returnsHref}>Return / exchange</Link>
          </Button>
        ) : null}
        <Button
          asChild
          className="h-[50px] flex-1 px-2 text-xs font-medium tracking-[0.14em] uppercase"
        >
          <Link href={helpHref}>Get help</Link>
        </Button>
      </BottomBar>
    </OrderFrame>
  );
}
