import type { Metadata } from 'next';

import { SITE_NAME } from '@/lib/constants';

/*
 * One shape of metadata for every route: title (the root layout's "%s · Kaushal's"
 * template adds the brand), description, canonical, Open Graph and Twitter card. Next merges
 * metadata shallowly, so a page that sets only a title would keep the home page's Open
 * Graph title and description; building everything here keeps each share preview right.
 */

/** 1200×630 brand card (app/og-default.png/route.tsx) for pages without their own image. */
export const OG_DEFAULT_IMAGE = {
  url: '/og-default.png',
  width: 1200,
  height: 630,
  alt: `${SITE_NAME} — indo-western womenswear`,
};

export const DEFAULT_DESCRIPTION =
  '[Site description — indo-western womenswear: kurtis, lehengas and sarees, made in India.]';

/** Kept out of search results: account, bag, checkout, search, wishlist, styleguide. */
export const NOINDEX: NonNullable<Metadata['robots']> = { index: false, follow: true };

type Image = { url: string; width?: number; height?: number; alt?: string };

export type PageSeo = {
  /** Without the brand: "Kurti", "Contact us". */
  title: string;
  /** Set to use the title as-is (home: the brand leads). */
  absoluteTitle?: boolean;
  description?: string;
  /** Path of the canonical URL, e.g. "/shop/kurti" (resolved against metadataBase). */
  path: string;
  noindex?: boolean;
  image?: Image | null;
  /** Open Graph type; products add og:type=product through `other`. */
  type?: 'website' | 'article';
  other?: Metadata['other'];
};

/** Full metadata for one route. */
export function buildMetadata({
  title,
  absoluteTitle = false,
  description = DEFAULT_DESCRIPTION,
  path,
  noindex = false,
  image,
  type = 'website',
  other,
}: PageSeo): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`;
  const images = [image?.url ? image : OG_DEFAULT_IMAGE];
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      // A page that sets og:type itself (products: "product") must not get a second one.
      ...(!(other && 'og:type' in other) && { type }),
      siteName: SITE_NAME,
      locale: 'en_IN',
      title: fullTitle,
      description,
      url: path,
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: images.map((i) => i.url),
    },
    ...(noindex && { robots: NOINDEX }),
    ...(other && { other }),
  };
}
