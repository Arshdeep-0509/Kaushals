import { ProductCard, ProductGrid, ProductRail, SectionHeading } from '@/components/common';
import { Stagger, StaggerItem } from '@/components/motion';
import type { ProductCardData, SectionCopy } from '@/lib/types';

type NewArrivalsProps = {
  copy: SectionCopy;
  products: ProductCardData[];
};

/**
 * White band. Mobile/tablet: rail of compact cards (60% / 36% wide), no quick add.
 * Desktop: 4-column grid of default cards with hover quick add.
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

      {/* Mobile + tablet */}
      <Stagger count={products.length} className="lg:hidden">
        <ProductRail
          label={copy.title}
          arrows={false}
          itemBasis={{ base: '60%', md: '36%' }}
          trackClassName="gap-3 md:gap-4"
        >
          {products.map((product) => (
            <StaggerItem key={product.handle}>
              <ProductCard
                product={product}
                variant="compact"
                showQuickAdd={false}
                sizes="(min-width: 768px) 36vw, 60vw"
              />
            </StaggerItem>
          ))}
        </ProductRail>
      </Stagger>

      {/* Desktop */}
      <div className="container-site hidden lg:block">
        <Stagger count={products.length}>
          <ProductGrid
            columns={{ lg: 4 }}
            className="lg:gap-x-6 lg:gap-y-8"
            aria-label={copy.title}
          >
            {products.map((product) => (
              <StaggerItem key={product.handle}>
                <ProductCard product={product} sizes="(min-width: 1440px) 340px, 25vw" />
              </StaggerItem>
            ))}
          </ProductGrid>
        </Stagger>
      </div>
    </section>
  );
}
