import { ProductCard } from '@/components/common/product-card';
import { SectionHeading } from '@/components/common/section-heading';
import { Stagger, StaggerItem } from '@/components/motion/stagger';
import type { ProductCardData, SectionCopy } from '@/lib/types';
import { TrackedList } from '@/components/analytics/tracked-list';

type NewArrivalsProps = {
  copy: SectionCopy;
  products: ProductCardData[];
};

/**
 * White band. One list of cards: below lg a native scroll-snap rail (60% / 36% wide, compact,
 * no quick add); at lg a 4-column grid of default cards with hover quick add. Rendering the
 * cards once (not a rail plus a grid) halves the DOM and hydration work.
 */
export function NewArrivals({ copy, products }: NewArrivalsProps) {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="home-new-arrivals" className="bg-white py-11 md:py-16 lg:py-24">
      <div className="container-site">
        <SectionHeading
          id="home-new-arrivals"
          align="left"
          eyebrow={copy.eyebrow}
          title={copy.title}
          titleItalic={copy.titleItalic}
          action={copy.action}
        />
      </div>

      <TrackedList
        id="home-new-arrivals"
        name={copy.title}
        products={products}
        className="container-site max-lg:px-0!"
      >
        <Stagger
          as="ul"
          count={products.length}
          aria-label={copy.title}
          className={[
            // Rail (mobile + tablet)
            'scrollbar-none flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain',
            'scroll-px-5 px-5 md:scroll-px-8 md:gap-4 md:px-8',
            // Grid (desktop)
            'lg:grid lg:grid-cols-4 lg:gap-x-6 lg:gap-y-8 lg:overflow-visible lg:px-0',
          ].join(' ')}
        >
          {products.map((product) => (
            <StaggerItem
              key={product.handle}
              as="li"
              className="min-w-0 shrink-0 grow-0 basis-[60%] snap-start md:basis-[36%] lg:basis-auto"
            >
              <ProductCard
                product={product}
                variant="responsive"
                // Same hover as the shop grid: back photo, then arrows through every image.
                imageSlider
                showQuickAdd={false}
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 36vw, 60vw"
              />
            </StaggerItem>
          ))}
        </Stagger>
      </TrackedList>
    </section>
  );
}
