/** The Money Check quiz is a separate app (waitlist/), served here under /check. */
const DEV_CHECK_ORIGIN = 'http://localhost:3008';
const PROD_CHECK_ORIGIN = 'https://early.joinmazal.org';

function resolveCheckOrigin() {
  const fallback = process.env.NODE_ENV === 'development' ? DEV_CHECK_ORIGIN : PROD_CHECK_ORIGIN;
  const raw = process.env.CHECK_ORIGIN?.trim() || fallback;
  const invalid = `CHECK_ORIGIN must be an absolute http or https URL, got "${raw}"`;

  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(invalid);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error(invalid);
  return url.origin;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    // The /check rewrites are proxied to another origin; allow slow quiz responses.
    proxyTimeout: 45000,
  },
  images: {
    // AVIF first, WebP fallback: noticeably smaller hero and card photos on phones.
    formats: ['image/avif', 'image/webp'],
    // Next 16 only serves listed qualities. PhotoArc asks for 90.
    qualities: [75, 90],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          // Only directives that cannot affect how the pages render. No script-src: the pages use inline scripts.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        ],
      },
    ];
  },
  async rewrites() {
    const origin = resolveCheckOrigin();
    return {
      // The homepage is the static page in public/brand. Remove this to get app/page.tsx back.
      beforeFiles: [{ source: '/', destination: '/brand/index.html' }],
      afterFiles: [
        { source: '/check', destination: `${origin}/check` },
        { source: '/api/check', destination: `${origin}/api/check` },
        { source: '/api/event', destination: `${origin}/api/event` },
        { source: '/early-assets/:path*', destination: `${origin}/early-assets/:path*` },
        // The quiz page links its tab icons from the root, outside the asset prefix.
        // This site has no files at these two paths.
        { source: '/icon.svg', destination: `${origin}/icon.svg` },
        { source: '/apple-icon.png', destination: `${origin}/apple-icon.png` },
      ],
    };
  },
};

export default nextConfig;
