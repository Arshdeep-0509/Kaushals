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
  images: {
    // Shopify product and file images.
    remotePatterns: [new URL('https://cdn.shopify.com/**')],
  },
};

export default withBundleAnalyzer(nextConfig);
