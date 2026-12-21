import { describe, expect, it } from 'vitest';
// @ts-expect-error next.config.mjs ships without type declarations
import config from '../next.config.mjs';

describe('next config', () => {
  it('serves assets under /early-assets so the app can sit inside the main site', async () => {
    expect(config.assetPrefix).toBe('/early-assets');
    expect(await config.rewrites()).toEqual({
      beforeFiles: [{ source: '/early-assets/_next/:path*', destination: '/_next/:path*' }],
    });
  });

  it('keeps the security headers on every route', async () => {
    const [rule] = await config.headers();
    expect(rule.source).toBe('/(.*)');
    expect(rule.headers.map((h: { key: string }) => h.key)).toEqual([
      'X-Content-Type-Options',
      'Referrer-Policy',
      'X-Frame-Options',
      'Permissions-Policy',
      'Content-Security-Policy',
    ]);
  });
});
