import { Suspense } from 'react';
import type { Metadata } from 'next';

import { ProductPage } from '@/components/product/product-page';
import { ProductSkeleton } from '@/components/product/product-skeleton';
import { ROUTES } from '@/lib/constants';
import { getProduct, getProductHandles } from '@/lib/data';

export async function generateStaticParams() {
  const handles = await getProductHandles();
  return handles.map((handle) => ({ handle }));
}

export async function generateMetadata({
  params,
}: PageProps<'/products/[handle]'>): Promise<Metadata> {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) return {};

  const title = product.seo.title || `${product.title} · ${product.productType}`;
  const image = product.images[0];
  return {
    title,
    description: product.seo.description,
    // ?colour= / ?size= are selections of the same page.
    alternates: { canonical: ROUTES.product(handle) },
    openGraph: {
      title,
      description: product.seo.description,
      ...(image?.url && {
        images: [{ url: image.url, width: image.width, height: image.height, alt: image.alt }],
      }),
    },
  };
}

async function ProductRoute({
  params,
  searchParams,
}: Pick<PageProps<'/products/[handle]'>, 'params' | 'searchParams'>) {
  const { handle } = await params;
  return <ProductPage handle={handle} searchParams={searchParams} />;
}

export default function Page({ params, searchParams }: PageProps<'/products/[handle]'>) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductRoute params={params} searchParams={searchParams} />
    </Suspense>
  );
}
