import Link from 'next/link';

import { ProductCard } from '@/components/common/product-card';
import { ProductGrid } from '@/components/common/product-grid';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { Button } from '@/components/ui/button';
import type { ProductCardData, SectionCopy } from '@/lib/types';
import { TrackedList } from '@/components/analytics/tracked-list';

type BestsellersProps = {
  copy: SectionCopy;
  products: ProductCardData[];
};

/**
 * Mobile: centred heading, 2 columns of 4, full-width "View all bestsellers".
 * Tablet: heading left + "View all", 3 columns of 6. Desktop: 4 columns of 4 with quick add.
 */
export function Bestsellers({ copy, products }: BestsellersProps) {
  const items = products.slice(0, 6);
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="home-bestsellers" className="container-site py-11 md:py-16 lg:py-24">
      <header className="mb-5 flex flex-col items-center gap-1.5 text-center md:mb-7 md:flex-row md:items-end md:justify-between md:gap-6 md:text-left lg:mb-10">
        <div className="flex flex-col items-center gap-1.5 md:items-start md:gap-2 lg:gap-2.5">
          {copy.eyebrow ? <p className="text-eyebrow">{copy.eyebrow}</p> : null}
          <h2 id="home-bestsellers" className="text-h2 text-brown">
            {copy.title}
          </h2>
        </div>
        {copy.action ? (
          <Link
            href={copy.action.href}
            className="hidden min-h-11 items-center py-2.5 text-label text-brown underline decoration-gold decoration-1 underline-offset-[6px] hover:text-ink md:inline-flex"
          >
            {copy.action.label}
          </Link>
        ) : null}
      </header>

      <TrackedList id="home-bestsellers" name={copy.title} products={items}>
        <Stagger count={items.length}>
          <ProductGrid
            aria-label={copy.title}
            className="gap-x-3 gap-y-6 md:gap-x-4 md:gap-y-8 lg:gap-x-6 lg:gap-y-8"
            // Cards 5 and 6 fill the tablet's second row of three only.
            itemClassName={(index) => (index >= 4 ? 'hidden md:block lg:hidden' : undefined)}
          >
            {items.map((product) => (
              <StaggerItem key={product.handle}>
                <ProductCard
                  product={product}
                  variant="responsive"
                  // Same hover as the shop grid: back photo, then arrows through every image.
                  imageSlider
                  imageSwipe
                  showQuickAdd={false}
                  sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                />
              </StaggerItem>
            ))}
          </ProductGrid>
        </Stagger>
      </TrackedList>

      {copy.action ? (
        <Button asChild variant="outline" className="mt-7 h-13 w-full md:hidden">
          <Link href={copy.action.href}>{copy.mobileActionLabel ?? copy.action.label}</Link>
        </Button>
      ) : null}
    </section>
  );
}
