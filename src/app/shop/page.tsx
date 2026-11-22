import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { getCollection } from '@/lib/data';

export const metadata: Metadata = { title: 'All Products' };

export default async function ShopPage() {
  const result = await getCollection('all');
  if (!result) notFound();

  return (
    <main className="container-site section-y">
      <h1 className="text-h1">All Products</h1>
      <p className="mt-4 text-body text-brown-soft">{result.collection.productCount} products</p>
    </main>
  );
}
