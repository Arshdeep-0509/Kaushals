import type { Metadata } from 'next';

import { SITE_NAME } from '@/lib/constants';

/*
 * One shape of metadata for every route: title (the root layout's "%s · Kaushal's"
 * template adds the brand), description, canonical, Open Graph and Twitter card. Next merges
 * metadata shallowly, so a page that sets only a title would keep the home page's Open
 * Graph title and description; building everything here keeps each share preview right.
 */

/** The line on the brand card, one string per row. */
export const SHARE_TAGLINE = ['Tradition,', 'worn your way'];

/** 1200×630 brand card (app/og-default.png/route.tsx) for pages without their own image. */
export const OG_DEFAULT_IMAGE = {
  url: '/og-default.png',
  width: 1200,
  height: 630,
  alt: `${SITE_NAME} — ${SHARE_TAGLINE.join(' ')}. Indo-western kurtis, lehengas and sarees`,
};

export const DEFAULT_DESCRIPTION =
  "Indo-western womenswear by Kaushal's. Shop kurtis, lehengas and sarees for everyday, festive and wedding wear, in silk, chanderi, cotton and organza.";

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

/** Shopify's CDN, or a store domain's /cdn/shop/ path: both resize with URL parameters. */
function isShopifyImage(url: string) {
  if (!URL.canParse(url)) return false;
  const { hostname, pathname } = new URL(url);
  return hostname === 'cdn.shopify.com' || pathname.startsWith('/cdn/shop/');
}

/**
 * A product photo as a share image. Originals can be several MB, which WhatsApp drops, and
 * are portrait: ask Shopify's CDN for the 1200×630 centre instead (smaller when the photo
 * is; the CDN never enlarges). Null without a photo, so the page uses the brand card.
 */
export function shareImage(
  image: { url: string | null; width: number; height: number; alt: string } | undefined,
): Image | null {
  if (!image?.url) return null;
  if (!isShopifyImage(image.url)) return { ...image, url: image.url };

  const { width: maxWidth, height: maxHeight } = OG_DEFAULT_IMAGE;
  const scale = Math.min(1, image.width / maxWidth, image.height / maxHeight);
  const width = Math.round(maxWidth * scale);
  const height = Math.round(maxHeight * scale);
  const url = new URL(image.url);
  url.searchParams.set('width', String(width));
  url.searchParams.set('height', String(height));
  url.searchParams.set('crop', 'center');
  return { url: url.href, width, height, alt: image.alt };
}

/** Full metadata for one route. */
export function buildMetadata({
  title,
  absoluteTitle = false,
  description: ownDescription,
  path,
  noindex = false,
  image,
  type = 'website',
  other,
}: PageSeo): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${SITE_NAME}`;
  // Shopify sends an empty string for a missing SEO description.
  const description = ownDescription?.trim() || DEFAULT_DESCRIPTION;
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
