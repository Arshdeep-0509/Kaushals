import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Shopify product and file images.
    remotePatterns: [new URL('https://cdn.shopify.com/**')],
  },
};

export default nextConfig;
