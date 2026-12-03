import {
  ImagePlaceholder,
  type ImageRatio,
  type ImageTone,
} from '@/components/common/image-placeholder';
import { Ornament } from '@/components/common/ornament';
import { PriceTag } from '@/components/common/price-tag';
import { ProductCard } from '@/components/common/product-card';
import { ProductGrid } from '@/components/common/product-grid';
import { ProductRail } from '@/components/common/product-rail';
import { SectionHeading } from '@/components/common/section-heading';
import { SkeletonCard } from '@/components/common/skeleton-card';
import { Wordmark } from '@/components/common/wordmark';
import { ROUTES } from '@/lib/constants';
import type { Money, ProductCardData } from '@/lib/types';

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-5 text-eyebrow">{title}</h3>
      {children}
    </div>
  );
}

const ratios: ImageRatio[] = ['3/4', '4/5', '1/1', '9/16', '16/9'];
const tones: ImageTone[] = ['light', 'sand', 'dark'];
const inr = (amount: number): Money => ({ amount, currencyCode: 'INR' });

/** Server half of the "Common components" styleguide section. Products come from lib/data. */
export function CommonShowcase({
  products,
  featured,
}: {
  products: ProductCardData[];
  /** One New, one Sale, one Sold out. */
  featured: ProductCardData[];
}) {
  return (
    <div className="grid grid-cols-1 gap-14 md:gap-16">
      <Block title="ImagePlaceholder · ratios (light)">
        <div className="grid grid-cols-2 items-start gap-4 md:grid-cols-5">
          {ratios.map((ratio) => (
            <ImagePlaceholder
              key={ratio}
              ratio={ratio}
              label={`Ratio ${ratio.replace('/', ':')}`}
            />
          ))}
        </div>
      </Block>

      <Block title="ImagePlaceholder · tones">
        <div className="grid grid-cols-3 gap-4 md:max-w-2xl">
          {tones.map((tone) => (
            <ImagePlaceholder key={tone} ratio="4/5" tone={tone} label={`Tone · ${tone}`} />
          ))}
        </div>
      </Block>

      <Block title="Ornament · center / left / line-only">
        <div className="grid gap-8">
          <Ornament />
          <Ornament variant="left" />
          <Ornament variant="line-only" />
        </div>
      </Block>

      <Block title="Wordmark · brown / ivory">
        <div className="flex flex-wrap items-center gap-8">
          <Wordmark />
          <div className="bg-espresso px-6 py-3">
            <Wordmark tone="ivory" />
          </div>
        </div>
      </Block>

      <Block title="SectionHeading · centre (with ornament)">
        <SectionHeading eyebrow="Curated for you" title="Shop by Category" titleItalic="Category" />
      </Block>

      <Block title="SectionHeading · left with action">
        <SectionHeading
          eyebrow="Just in"
          title="New Arrivals"
          align="left"
          as="h3"
          action={{ label: 'View all', href: ROUTES.collection('new-arrivals') }}
        />
      </Block>

      <Block title="PriceTag · regular / sale / sizes">
        <div className="grid gap-4">
          <PriceTag price={inr(3495)} />
          <PriceTag price={inr(4295)} compareAtPrice={inr(5495)} />
          <PriceTag price={inr(16495)} compareAtPrice={inr(20995)} size="sm" />
          <PriceTag price={inr(22495)} compareAtPrice={inr(27995)} size="lg" />
        </div>
      </Block>

      <Block title="ProductCard · default (New, Sale, Sold out)">
        <ProductGrid columns={{ base: 2, md: 3, lg: 3 }} className="lg:max-w-4xl">
          {featured.map((product) => (
            <ProductCard key={product.handle} product={product} />
          ))}
        </ProductGrid>
      </Block>

      <Block title="ProductCard · compact">
        <ProductGrid columns={{ base: 2, md: 3, lg: 4 }} className="lg:max-w-4xl">
          {featured.map((product) => (
            <ProductCard key={product.handle} product={product} variant="compact" />
          ))}
        </ProductGrid>
      </Block>

      <Block title="ProductGrid · 8 products">
        <ProductGrid aria-label="Product grid example">
          {products.slice(0, 8).map((product, i) => (
            <ProductCard
              key={product.handle}
              product={product}
              variant="compact"
              priority={i < 2}
            />
          ))}
        </ProductGrid>
      </Block>

      <Block title="ProductRail · 6 products">
        {/* Rails are full-bleed; cancel the page gutter so it lines up with content. */}
        <div className="-mx-5 md:-mx-8 lg:-mx-10">
          <ProductRail label="Rail example">
            {products.slice(8, 14).map((product) => (
              <ProductCard key={product.handle} product={product} variant="compact" />
            ))}
          </ProductRail>
        </div>
      </Block>

      <Block title="SkeletonCard">
        <div role="status" aria-label="Loading products">
          <ProductGrid>
            {Array.from({ length: 4 }, (_, i) => (
              <SkeletonCard key={i} />
            ))}
          </ProductGrid>
        </div>
      </Block>
    </div>
  );
}
