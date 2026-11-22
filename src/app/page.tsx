import type { Metadata } from 'next';

import { JsonLd } from '@/components/common/json-ld';
import { Bestsellers } from '@/components/home/bestsellers';
import { Editorial } from '@/components/home/editorial';
import { Hero } from '@/components/home/hero';
import { NewArrivals } from '@/components/home/new-arrivals';
import { Newsletter } from '@/components/home/newsletter';
import { PromiseStrip } from '@/components/home/promise-strip';
import { QuickCategoryChips } from '@/components/home/quick-category-chips';
import { ShopByCategory } from '@/components/home/shop-by-category';
import { ShopByOccasion } from '@/components/home/shop-by-occasion';
import { ThroughOurLens } from '@/components/home/through-our-lens';
import { TransparentHeader } from '@/components/layout/transparent-header';
import { INSTAGRAM_CONFIGURED, INSTAGRAM_URL, ROUTES, SITE_NAME } from '@/lib/constants';
import { getHomeContent } from '@/lib/data';
import { env } from '@/lib/env';

const TITLE = "Kaushal's — Indo-western womenswear";
const DESCRIPTION =
  '[Meta description — kurtis, lehengas and sarees, handcrafted in India. 150–160 characters.]';

export const metadata: Metadata = {
  // Absolute: the home title does not take the "%s · Kaushal's" template.
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    url: '/',
    locale: 'en_IN',
  },
};

/* <TransparentHeader /> makes the site header overlay the hero until 80px of scroll. */
export default async function HomePage() {
  const home = await getHomeContent();

  const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_NAME,
      url: siteUrl,
      logo: `${siteUrl}/icon`,
      ...(INSTAGRAM_CONFIGURED ? { sameAs: [INSTAGRAM_URL] } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url: siteUrl,
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${siteUrl}${ROUTES.search}?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ];

  return (
    <>
      <JsonLd data={structuredData} />
      <TransparentHeader />
      <Hero slides={home.hero} />
      <QuickCategoryChips />
      <ShopByCategory copy={home.sectionCopy.categories} categories={home.categories} />
      <NewArrivals copy={home.sectionCopy.newArrivals} products={home.newArrivals} />
      <Editorial content={home.editorial} />
      <ShopByOccasion copy={home.sectionCopy.occasions} occasions={home.occasions} />
      <Bestsellers copy={home.sectionCopy.bestsellers} products={home.bestsellers} />
      <PromiseStrip promises={home.promises} />
      <ThroughOurLens copy={home.sectionCopy.instagram} posts={home.instagram} />
      <Newsletter copy={home.sectionCopy.newsletter} />
    </>
  );
}
