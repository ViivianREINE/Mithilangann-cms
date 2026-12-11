import type { NextConfig } from 'next';

/** The CMS is a client-rendered editorial app; all data access goes through the authenticated Mithilangan API. */
const nextConfig: NextConfig = {
  cacheComponents: false,
  poweredByHeader: false,
  images: { unoptimized: true },
  turbopack: { rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } } },
  async headers() {
    return [{ source: '/(.*)', headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'same-origin' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
    ] }];
  },
};
export default nextConfig;
