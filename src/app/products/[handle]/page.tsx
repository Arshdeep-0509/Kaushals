import { Suspense } from 'react';
import { notFound } from 'next/navigation';

import { Skeleton } from '@/components/ui/skeleton';
import { getProduct, getProductHandles } from '@/lib/data';
import { formatINR } from '@/lib/utils';

export async function generateStaticParams() {
  const handles = await getProductHandles();
  return handles.map((handle) => ({ handle }));
}

async function ProductStub({ params }: Pick<PageProps<'/products/[handle]'>, 'params'>) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) notFound();

  const price = Math.min(...product.variants.map((v) => v.price.amount));

  return (
    <>
      <p className="text-eyebrow">{product.productType}</p>
      <h1 className="mt-3 text-h1">{product.title}</h1>
      <p className="mt-4 text-price">{formatINR(price)}</p>
      <p className="mt-2 text-small text-brown-soft">
        {product.handle} · {product.variants.length} variants
        {product.badge ? ` · ${product.badge}` : ''}
      </p>
    </>
  );
}

export default function ProductPage({ params }: PageProps<'/products/[handle]'>) {
  return (
    <main className="container-site section-y">
      <Suspense fallback={<Skeleton className="h-11 w-56" />}>
        <ProductStub params={params} />
      </Suspense>
    </main>
  );
}
