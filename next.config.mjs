import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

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

const isDev = process.env.NODE_ENV === 'development';

/** Pages load and send only to this site, unless a page adds something here. */
function contentPolicy(extra = {}) {
  const sources = {
    'default-src': "'self'",
    // Next writes small inline scripts into every page and the pages are static, so inline ones have to stay allowed.
    'script-src': "'self' 'unsafe-inline'",
    'style-src': "'self' 'unsafe-inline'",
    'img-src': "'self' data:",
    'font-src': "'self'",
    'connect-src': "'self'",
    'frame-src': "'none'",
    'object-src': "'none'",
    'base-uri': "'self'",
    'form-action': "'self'",
    'frame-ancestors': "'self'",
    ...extra,
  };
  if (isDev) {
    sources['script-src'] += " 'unsafe-eval'";
    sources['connect-src'] += ' ws:';
  }
  return Object.entries(sources).map(([name, allowed]) => `${name} ${allowed}`).join('; ');
}

/**
 * The homepage is one file that Next does not touch, so its own inline scripts can be named by their hash and no other
 * inline script runs. Read from the file at build time: a change to the page needs no change here.
 */
function homepagePolicy() {
  // Browsers read every line break as a plain one before they hash.
  const html = readFileSync(new URL('public/brand/index.html', import.meta.url), 'utf8').replace(/\r\n?/g, '\n');
  const inline = [...html.matchAll(/<script(?![^>]*\ssrc\s*=)[^>]*>([\s\S]*?)<\/script\s*>/gi)];
  const hashes = inline.map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);
  const humanCheck = 'https://challenges.cloudflare.com';
  return contentPolicy({
    'script-src': `'self' ${isDev ? "'unsafe-inline'" : hashes.join(' ')} ${humanCheck}`,
    // The competition videos load Facebook's player in a frame after a tap.
    'frame-src': `${humanCheck} https://www.facebook.com`,
  });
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
    const policy = (source, value) => ({ source, headers: [{ key: 'Content-Security-Policy', value }] });
    const homepage = homepagePolicy();
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), midi=(), bluetooth=(), display-capture=()',
          },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Content-Security-Policy', value: contentPolicy() },
        ],
      },
      // The homepage's pictures and fonts keep their names when they change, so a browser holds them for a while and no longer.
      { source: '/brand/img/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/brand/fonts/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=604800' }] },
      // For the same header, the last rule that fits a path counts.
      policy('/', homepage),
      policy('/brand/index.html', homepage),
      // A lesson is a PDF. Browsers apply the policy to their own viewer, so it only says what cannot affect that.
      policy('/lessons/:file(.+\\.pdf)', "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"),
    ];
  },
  // Unfinished pages (issue #28). Remove an entry to bring its page back.
  async redirects() {
    return [
      { source: '/workshop', destination: '/', permanent: false },
      { source: '/live', destination: '/', permanent: false },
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
