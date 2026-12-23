import { describe, expect, it } from 'vitest';
// @ts-expect-error next.config.mjs ships without type declarations
import config from '../next.config.mjs';

type Header = { key: string; value: string };

const rules: { source: string; headers: Header[] }[] = await config.headers();
const valueOf = (key: string) => rules[0].headers.find((h) => h.key === key)?.value ?? '';
/** The policy as directive name to its sources. */
const policy = new Map(valueOf('Content-Security-Policy').split('; ').map((line) => [line.split(' ')[0], line.split(' ').slice(1)] as const));

describe('next config', () => {
  it('serves assets under /early-assets so the app can sit inside the main site', async () => {
    expect(config.assetPrefix).toBe('/early-assets');
    expect(await config.rewrites()).toEqual({
      beforeFiles: [{ source: '/early-assets/_next/:path*', destination: '/_next/:path*' }],
    });
  });

  it('keeps the security headers on every route', () => {
    expect(rules).toHaveLength(1);
    expect(rules[0].source).toBe('/(.*)');
    expect(rules[0].headers.map((h) => h.key)).toEqual([
      'X-Content-Type-Options',
      'Referrer-Policy',
      'X-Frame-Options',
      'Permissions-Policy',
      'Strict-Transport-Security',
      'Cross-Origin-Opener-Policy',
      'Content-Security-Policy',
    ]);
    expect(config.poweredByHeader).toBe(false);
  });

  it('lets pages load and send only to this site', () => {
    const allowed = [...policy.values()].flat();
    expect(allowed.filter((source) => !["'self'", "'none'", "'unsafe-inline'", 'data:'].includes(source))).toEqual([]);
    expect(policy.get('default-src')).toEqual(["'self'"]);
    expect(policy.get('connect-src')).toEqual(["'self'"]);
    expect(policy.get('form-action')).toEqual(["'self'"]);
    ['object-src', 'frame-src', 'frame-ancestors'].forEach((name) => expect(policy.get(name)).toEqual(["'none'"]));
    expect([...policy].filter(([, sources]) => sources.includes('data:')).map(([name]) => name)).toEqual(['img-src']);
  });

  it('does not block the inline scripts that Next writes into every page', () => {
    // A hash or a nonce would make browsers ignore 'unsafe-inline'.
    expect(policy.get('script-src')).toEqual(["'self'", "'unsafe-inline'"]);
  });
});
