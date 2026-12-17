import { includedTax } from '@/lib/cart/math';
import { formatDate } from '@/lib/account/format';
import type { Order } from '@/lib/account/types';
import { SITE_NAME } from '@/lib/constants';
import { cn, formatINR } from '@/lib/utils';

import { AddressLines } from './account-parts';
import { PrintButton } from './print-button';

const cell = 'border-b border-gold-soft py-3 align-top';
const head = 'border-b border-brown py-2.5 text-[11px] font-medium tracking-[0.16em] uppercase';

/**
 * Printable invoice: plain HTML on an A4-wide sheet. The browser's own print dialog saves it
 * as a PDF. The bracketed seller details are placeholders until the business confirms them;
 * Shopify has no invoice of its own (an app such as Order Printer makes the legal one).
 */
export function Invoice({ order }: { order: Order }) {
  const billTo = order.shippingAddress;
  const extra = order.itemCount - order.lines.reduce((sum, l) => sum + l.quantity, 0);
  return (
    <main className="print:text-black min-h-dvh bg-sand py-8 text-sm text-brown max-md:py-0 print:bg-white print:py-0">
      <style>{'@page { size: A4; margin: 16mm; }'}</style>
      <div className="mx-auto mb-4 flex max-w-[794px] justify-end px-5 max-md:py-4 md:px-0 print:hidden">
        <PrintButton />
      </div>
      <article className="mx-auto max-w-[794px] bg-white px-5 py-8 md:p-12 print:max-w-none print:p-0">
        <header className="flex flex-wrap justify-between gap-6">
          <div>
            <p className="font-display text-2xl tracking-[0.2em] uppercase">{SITE_NAME}</p>
            <p className="mt-2 leading-relaxed">
              [Registered business name]
              <br />
              [Registered address]
              <br />
              GSTIN: [GSTIN]
            </p>
          </div>
          <div className="md:text-right">
            <h1 className="font-display text-2xl">Invoice</h1>
            <p className="mt-2 leading-relaxed">
              Order #{order.number}
              <br />
              {formatDate(order.processedAt)}
              <br />
              {order.financialStatus} · {order.paymentMethod}
            </p>
          </div>
        </header>

        <section className="mt-8">
          <h2 className="text-[11px] font-medium tracking-[0.16em] uppercase">Deliver to</h2>
          <AddressLines address={billTo} className="mt-1.5 text-sm leading-relaxed" />
        </section>

        <table className="mt-8 w-full border-collapse text-left">
          <thead>
            <tr>
              <th scope="col" className={head}>
                Item
              </th>
              <th scope="col" className={cn(head, 'px-3 text-right')}>
                Qty
              </th>
              <th
                scope="col"
                className={cn(head, 'px-3 text-right max-md:hidden print:table-cell')}
              >
                Price
              </th>
              <th scope="col" className={cn(head, 'text-right')}>
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((line) => (
              <tr key={line.id} className="break-inside-avoid">
                <td className={cell}>
                  {line.title}
                  <span className="print:text-black block text-brown-soft">
                    {[line.productType, line.colour, line.size].filter(Boolean).join(' · ')}
                  </span>
                </td>
                <td className={cn(cell, 'px-3 text-right tabular-nums')}>{line.quantity}</td>
                <td
                  className={cn(
                    cell,
                    'px-3 text-right tabular-nums max-md:hidden print:table-cell',
                  )}
                >
                  {formatINR(line.price.amount)}
                </td>
                <td className={cn(cell, 'text-right tabular-nums')}>
                  {formatINR(line.price.amount * line.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {extra > 0 ? <p className="mt-3">and {extra} more items</p> : null}

        <dl className="mt-6 ml-auto flex max-w-[280px] flex-col gap-2 [&>div]:flex [&>div]:justify-between">
          <div>
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatINR(order.subtotal.amount)}</dd>
          </div>
          {order.discount.amount > 0 ? (
            <div>
              <dt>Discount</dt>
              <dd className="tabular-nums">− {formatINR(order.discount.amount)}</dd>
            </div>
          ) : null}
          <div>
            <dt>Shipping</dt>
            <dd>{order.shipping.amount ? formatINR(order.shipping.amount) : 'Free'}</dd>
          </div>
          <div className="border-t border-brown pt-2 text-base font-medium">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatINR(order.total.amount)}</dd>
          </div>
          <div className="print:text-black text-xs text-brown-soft">
            <dt>Taxes included</dt>
            <dd className="tabular-nums">{formatINR(includedTax(order.total.amount))}</dd>
          </div>
        </dl>
      </article>
    </main>
  );
}
