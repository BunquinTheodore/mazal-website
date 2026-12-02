/**
 * The main site serves this app at /check through rewrites. A prefix of its own keeps
 * these build files apart from the main site's /_next files. The rewrite below makes the
 * same paths work when this app runs on its own.
 */
const ASSET_PREFIX = '/early-assets';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  assetPrefix: ASSET_PREFIX,
  async rewrites() {
    return {
      beforeFiles: [{ source: `${ASSET_PREFIX}/_next/:path*`, destination: '/_next/:path*' }],
    };
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
