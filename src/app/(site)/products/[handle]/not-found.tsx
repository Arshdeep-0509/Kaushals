import Link from 'next/link';

import { Ornament } from '@/components/common/ornament';
import { ProductCard } from '@/components/common/product-card';
import { ProductGrid } from '@/components/common/product-grid';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/lib/constants';
import { getCollection } from '@/lib/data';
import { createListingState } from '@/lib/listing/state';

/** Unknown or retired product: say so, offer four bestsellers and the full catalogue. */
export default async function ProductNotFound() {
  const bestsellers = await getCollection(
    'bestsellers',
    createListingState({ sort: 'bestselling' }),
  );
  const cards = bestsellers?.products.slice(0, 4) ?? [];

  return (
    <div className="container-site flex flex-col items-center pt-14 pb-16 text-center md:pt-20 md:pb-24">
      <Ornament />
      <h1 className="mt-4 text-h2 text-brown">This piece is no longer available</h1>
      <p className="mt-3 max-w-[460px] text-[15px] text-brown-soft">
        It may have sold out or moved. Here are a few of our bestsellers instead.
      </p>
      {cards.length ? (
        <ProductGrid aria-label="Bestsellers" className="mt-10 w-full text-left">
          {cards.map((card) => (
            <ProductCard
              key={card.handle}
              product={card}
              variant="responsive"
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
            />
          ))}
        </ProductGrid>
      ) : null}
      {/* Same actions as the site 404: the catalogue, then home as the primary. */}
      <div className="mt-10 flex w-full flex-col gap-2.5 md:w-auto md:flex-row md:gap-3">
        <Button asChild variant="outline" className="h-12 px-[26px]">
          <Link href={ROUTES.shop}>Browse all products</Link>
        </Button>
        <Button asChild className="h-12 px-[26px]">
          <Link href={ROUTES.home}>Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
