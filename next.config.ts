import bundleAnalyzer from '@next/bundle-analyzer';
import type { NextConfig } from 'next';

/*
 * Bundle analysis:
 *   pnpm analyze                       Turbopack analyzer (Next 16, recommended)
 *   ANALYZE=true pnpm build --webpack  @next/bundle-analyzer treemaps (webpack builds only)
 */
const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === 'true' });

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    /*
     * Catalogue and content (home, collections, products, recommendations, pages): served
     * from the prerendered shell, refreshed in the background at most every 5 minutes, and
     * expired at once by the Shopify webhooks (/api/revalidate -> revalidateTag).
     */
    catalog: { stale: 300, revalidate: 300, expire: 86_400 },
  },
  images: {
    // Shopify product and file images.
    remotePatterns: [new URL('https://cdn.shopify.com/**')],
  },
};

export default withBundleAnalyzer(nextConfig);
