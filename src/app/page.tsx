import type { Metadata } from 'next';

import {
  Bestsellers,
  Editorial,
  Hero,
  NewArrivals,
  Newsletter,
  PromiseStrip,
  QuickCategoryChips,
  ShopByCategory,
  ShopByOccasion,
  ThroughOurLens,
} from '@/components/home';
import { SITE_NAME } from '@/lib/constants';
import { getHomeContent } from '@/lib/data';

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

/*
 * The transparent header over the hero comes from TRANSPARENT_HEADER_ROUTES ('/') in
 * src/lib/constants.ts, so SiteShell renders it transparent here without a page prop.
 */
export default async function HomePage() {
  const home = await getHomeContent();

  return (
    <>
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
