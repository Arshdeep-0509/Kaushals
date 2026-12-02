import { notFound } from 'next/navigation';

import { JsonLd } from '@/components/common/json-ld';
import { OwnMobileHeader } from '@/components/layout/own-mobile-header';
import { Breadcrumbs } from '@/components/listing/breadcrumbs';
import { getProduct, getSizeChart } from '@/lib/data';
import { env } from '@/lib/env';
import { productJsonLd } from '@/lib/product-json-ld';
import { sanitizeHtml } from '@/lib/sanitize-html';

import { BuyPanel } from './buy-panel';
import { ProductGallery } from './product-gallery';
import { ProductProvider } from './product-provider';
import { ProductRecommendations } from './product-recommendations';
import { ProductTopBar } from './product-top-bar';
import { RecentlyViewed } from './recently-viewed';
import { initialSelection } from './selection';

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.slice(0, 40);

/**
 * Product page body. Reads searchParams (?colour=&size=), so render it inside <Suspense>.
 * - lg: breadcrumb, then gallery (flex 999 1 560px) + sticky buy panel (1 1 380px, ≤480px).
 * - md: 32px padding, gallery 420px wide + sticky buy panel.
 * - mobile: own top bar (site header hidden), full-bleed carousel, then the buy panel.
 * Below the row, full width: Complete the Look, You May Also Like, Recently Viewed.
 * Structured data: Product (offers per variant) here, BreadcrumbList from <Breadcrumbs>.
 */
export async function ProductPage({
  handle,
  searchParams,
}: {
  handle: string;
  searchParams: Promise<RawParams>;
}) {
  const product = await getProduct(handle);
  if (!product) notFound();

  const query = await searchParams;
  const initial = initialSelection(product, {
    colour: first(query.colour),
    size: first(query.size),
  });
  const category = product.breadcrumbs.length > 2 ? product.breadcrumbs[1] : undefined;
  const sizeChart = await getSizeChart(product.productType);

  return (
    <>
      <OwnMobileHeader />
      <ProductTopBar
        title={product.title}
        backLabel={category ? `Back to ${category.label}` : 'Back to shop'}
      />

      <JsonLd data={productJsonLd(product, env.NEXT_PUBLIC_SITE_URL)} />

      <div className="md:container-site md:pt-5 lg:pt-6">
        <Breadcrumbs
          items={product.breadcrumbs}
          siteUrl={env.NEXT_PUBLIC_SITE_URL}
          className="mb-5 hidden md:block lg:mb-6"
        />

        <ProductProvider product={product} initial={initial}>
          <div className="md:flex md:items-start md:gap-7 lg:flex-wrap lg:gap-[clamp(32px,4vw,64px)]">
            <ProductGallery className="md:w-[420px] md:shrink-0 lg:w-auto lg:flex-[999_1_560px]" />

            {/* Sticky under the header; when the header hides on scroll it moves up with it. */}
            <section
              aria-label="Product details"
              className="px-5 pt-5 md:sticky md:top-[calc(84px+16px)] md:min-w-0 md:flex-1 md:px-0 md:pt-0 lg:top-[calc(84px+24px)] lg:max-w-[480px] lg:flex-[1_1_380px] [:root:has(header[data-hidden])_&]:md:top-4 [:root:has(header[data-hidden])_&]:lg:top-6"
            >
              <BuyPanel
                sizeChart={sizeChart}
                descriptionHtml={sanitizeHtml(product.descriptionHtml)}
              />
            </section>
          </div>
        </ProductProvider>
      </div>

      {/* Full-bleed rails need to sit outside the container. */}
      <div className="pb-16 md:pb-20 lg:pb-24">
        <ProductRecommendations product={product} />
        <RecentlyViewed current={product.handle} />
      </div>
    </>
  );
}
