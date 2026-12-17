import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { accountCard, AccountPageTitle } from '@/components/account/account-parts';
import { StatusPill } from '@/components/account/status-pill';
import { orderSummary } from '@/lib/account/format';
import { getCustomer, getOrder } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Order details',
  robots: { index: false, follow: true },
};

/** Stub: Prompt 26 builds the tracker, items, address and payment summary. */
export default async function OrderPage({ params }: PageProps<'/account/orders/[id]'>) {
  const { id } = await params;
  const [customer, order] = await Promise.all([getCustomer(), getOrder(id)]);
  if (!customer) return null; // signing out, see the layout
  if (!order) notFound();
  return (
    <section className="flex flex-col gap-4">
      <AccountPageTitle title={`Order #${order.number}`} />
      <div className={`${accountCard} flex flex-col gap-3 p-[18px] text-brown md:p-6`}>
        <StatusPill status={order.fulfillmentStatus} />
        <p className="text-sm text-brown-soft">{orderSummary(order)}</p>
        <ul className="flex flex-col gap-1 text-[15px]">
          {order.lines.map((line) => (
            <li key={line.id}>
              {line.title} · {line.colour} · {line.size} · Qty {line.quantity}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
