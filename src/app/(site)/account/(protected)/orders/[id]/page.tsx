import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { OrderDetail } from '@/components/account/order-detail';
import { getCustomer, getOrder } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Order details',
  robots: { index: false, follow: true },
};

/** One order. Not found when it does not exist or is somebody else's. */
export default async function OrderPage({ params }: PageProps<'/account/orders/[id]'>) {
  const { id } = await params;
  const [customer, order] = await Promise.all([getCustomer(), getOrder(id)]);
  if (!customer) return null; // signing out, see (sections)/layout.tsx
  if (!order) notFound();
  return <OrderDetail order={order} />;
}
