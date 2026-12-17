import type { Metadata } from 'next';

import { AccountPageTitle, NoOrders } from '@/components/account/account-parts';
import { OrdersList } from '@/components/account/orders-list';
import { getOrders } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Orders',
  robots: { index: false, follow: true },
};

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
