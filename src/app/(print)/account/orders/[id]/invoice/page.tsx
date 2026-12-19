import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';

import { Invoice } from '@/components/account/invoice';
import { getOrder } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { ROUTES } from '@/lib/constants';

export async function generateMetadata({
  params,
}: PageProps<'/account/orders/[id]/invoice'>): Promise<Metadata> {
  const { id } = await params;
  return buildMetadata({
    title: `Invoice ${id}`,
    description: 'A printable invoice for your order.',
    path: ROUTES.invoice(id),
    noindex: true,
  });
}

type Props = PageProps<'/account/orders/[id]/invoice'>;

async function InvoiceBody({ params }: Props) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();
  return <Invoice order={order} />;
}

/** Printable invoice, opened in a new tab. The (print) group adds no header or footer. */
export default function InvoicePage(props: Props) {
  return (
    <Suspense fallback={<p className="p-8 text-sm">Preparing your invoice…</p>}>
      <InvoiceBody {...props} />
    </Suspense>
  );
}
