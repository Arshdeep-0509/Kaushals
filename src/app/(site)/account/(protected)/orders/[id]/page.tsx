import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { OrderDetail } from '@/components/account/order-detail';
import { getCustomer, getOrder } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export async function generateMetadata({
  params,
}: PageProps<'/account/orders/[id]'>): Promise<Metadata> {
  const { id } = await params;
  return buildMetadata({
    title: `Order ${id}`,
    description: 'Status, items and delivery for your order.',
    path: ROUTES.order(id),
    noindex: true,
  });
}

/** One order. Not found when it does not exist or is somebody else's. */
export default async function OrderPage({ params }: PageProps<'/account/orders/[id]'>) {
  const { id } = await params;
  const [customer, order] = await Promise.all([getCustomer(), getOrder(id)]);
  if (!customer) return null; // signing out, see (sections)/layout.tsx
  if (!order) notFound();
  return <OrderDetail order={order} />;
}
