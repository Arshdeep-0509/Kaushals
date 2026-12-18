import type { Metadata } from 'next';

import { AccountPageTitle, NoOrders } from '@/components/account/account-parts';
import { OrdersList } from '@/components/account/orders-list';
import { getOrders } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export function generateMetadata(): Metadata {
  return buildMetadata({
    title: 'Orders',
    description: 'Every order you have placed, with its status.',
    path: ROUTES.orders,
    noindex: true,
  });
}

export default async function OrdersPage() {
  const page = await getOrders();
  if (!page) return null; // signing out, see the layout
  return (
    <section className="flex flex-col gap-4">
      <AccountPageTitle title="Order history" mobileTitle="Orders" />
      {page.orders.length ? <OrdersList initial={page} /> : <NoOrders />}
    </section>
  );
}
