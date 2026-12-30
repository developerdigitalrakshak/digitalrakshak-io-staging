import { securityHeaders } from './security-headers.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders({
          development: process.env.NODE_ENV === 'development',
          indexable: process.env.SITE_INDEXABLE === 'true',
        }),
      },
    ];
  },
};

export default nextConfig;
