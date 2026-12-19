import { ProductCard } from '@/components/common/product-card';
import { ProductGrid } from '@/components/common/product-grid';
import { ProductRail } from '@/components/common/product-rail';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import { getCardsByHandles } from '@/lib/data';
import type { ProductCardData, ProductDetail } from '@/lib/types';
import { cn } from '@/lib/utils';

import { RecommendationHeading, recommendationSection } from './recommendation-heading';
import { TrackedList } from '@/components/analytics/tracked-list';

const GRID_SIZES = '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw';

/**
 * Four cards: desktop 4-column grid (default cards, quick add on hover), tablet the first
 * three (compact), mobile a 2-column grid of four or, with `mobileRail`, a 46% rail.
 */
function RecommendationGrid({
  title,
  cards,
  mobileRail,
}: {
  title: string;
  cards: ProductCardData[];
  mobileRail?: boolean;
}) {
  const four = cards.slice(0, 4);
  return (
    <TrackedList
      id={`product-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
      name={title}
      products={four}
    >
      {mobileRail ? (
        <ProductRail
          label={title}
          itemBasis={{ base: '46%' }}
          arrows={false}
          className="md:hidden"
          trackClassName="gap-3"
        >
          {four.map((card) => (
            <ProductCard key={card.handle} product={card} variant="compact" sizes="46vw" />
          ))}
        </ProductRail>
      ) : null}
      <div className={cn('container-site max-md:px-3', mobileRail && 'hidden md:block')}>
        <Stagger count={four.length}>
          <ProductGrid
            aria-label={title}
            // The fourth card skips the tablet's single row of three.
            itemClassName={(index) => (index === 3 ? 'md:hidden lg:block' : undefined)}
          >
            {four.map((card) => (
              <StaggerItem key={card.handle}>
                <ProductCard product={card} variant="responsive" sizes={GRID_SIZES} />
              </StaggerItem>
            ))}
          </ProductGrid>
        </Stagger>
      </div>
    </TrackedList>
  );
}

/**
 * Complete the Look (complementary pieces) and You May Also Like (related pieces). Each
 * section is left out when it has nothing to show.
 */
export async function ProductRecommendations({ product }: { product: ProductDetail }) {
  const [look, related] = await Promise.all([
    getCardsByHandles(product.complementary),
    getCardsByHandles(product.related),
  ]);

  return (
    <>
      {look.length ? (
        <section aria-labelledby="complete-the-look" className={recommendationSection}>
          <RecommendationHeading id="complete-the-look" title="Complete the Look" />
          <RecommendationGrid title="Complete the Look" cards={look} mobileRail />
        </section>
      ) : null}
      {related.length ? (
        <section aria-labelledby="you-may-also-like" className={recommendationSection}>
          <RecommendationHeading id="you-may-also-like" title="You May Also Like" />
          <RecommendationGrid title="You May Also Like" cards={related} />
        </section>
      ) : null}
    </>
  );
}
