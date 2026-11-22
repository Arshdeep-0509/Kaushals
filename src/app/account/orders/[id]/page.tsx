import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = { title: 'Order details' };

/* Orders will come from the Shopify Customer Account API, so there are no static params. */
async function OrderStub({ params }: Pick<PageProps<'/account/orders/[id]'>, 'params'>) {
  const { id } = await params;
  return <h1 className="text-h1">Order {id}</h1>;
}

export default function OrderPage({ params }: PageProps<'/account/orders/[id]'>) {
  return (
    <main className="container-site section-y">
      <Suspense fallback={<Skeleton className="h-11 w-56" />}>
        <OrderStub params={params} />
      </Suspense>
    </main>
  );
}
