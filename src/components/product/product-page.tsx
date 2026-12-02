import { notFound } from 'next/navigation';

import { OwnMobileHeader } from '@/components/layout/own-mobile-header';
import { Breadcrumbs } from '@/components/listing/breadcrumbs';
import { getProduct } from '@/lib/data';
import { env } from '@/lib/env';
import { formatINR } from '@/lib/utils';

import { ProductGallery } from './product-gallery';
import { ProductProvider } from './product-provider';
import { ProductTopBar } from './product-top-bar';
import { initialSelection } from './selection';

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.slice(0, 40);

/**
 * Product page body. Reads searchParams (?colour=&size=), so render it inside <Suspense>.
 * - lg: breadcrumb, then gallery (flex 999 1 560px) + sticky buy panel (1 1 380px, ≤480px).
 * - md: 32px padding, gallery 420px wide + sticky buy panel.
 * - mobile: own top bar (site header hidden), full-bleed carousel, then the buy panel.
 * The buy panel is a placeholder until it is built; details and recommendations follow.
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
  const prices = product.variants.map((v) => v.price.amount);

  return (
    <>
      <OwnMobileHeader />
      <ProductTopBar
        title={product.title}
        backLabel={category ? `Back to ${category.label}` : 'Back to shop'}
      />

      <div className="pb-16 md:container-site md:pt-5 lg:pt-6 lg:pb-24">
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
              className="flex flex-col gap-2 px-5 pt-5 md:sticky md:top-[calc(84px+16px)] md:min-w-0 md:flex-1 md:px-0 md:pt-0 lg:top-[calc(84px+24px)] lg:max-w-[480px] lg:flex-[1_1_380px] [:root:has(header[data-hidden])_&]:md:top-4 [:root:has(header[data-hidden])_&]:lg:top-6"
            >
              <p className="text-eyebrow">
                {product.productType}
                {product.badge === 'New' ? ' · New arrival' : ''}
              </p>
              <h1 className="font-display text-[26px] leading-tight md:text-[28px] lg:text-[clamp(28px,2.6vw,38px)]">
                {product.title}
              </h1>
              <p className="text-[19px] font-medium lg:text-xl">{formatINR(Math.min(...prices))}</p>
              <div className="mt-4 grid min-h-64 place-items-center border border-dashed border-line p-6 text-center text-small text-brown-soft">
                Buy panel · colour, size, add to bag
              </div>
            </section>
          </div>

          {/* Details, reviews and recommendations land here. */}
        </ProductProvider>
      </div>
    </>
  );
}
