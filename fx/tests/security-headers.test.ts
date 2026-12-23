import { describe, expect, it } from 'vitest';
// @ts-expect-error next.config.mjs ships without type declarations
import config from '../next.config.mjs';

type Header = { key: string; value: string };

const rules: { source: string; headers: Header[] }[] = await config.headers();
const valueOf = (key: string) => rules[0].headers.find((h) => h.key === key)?.value ?? '';
/** The policy as directive name to its sources. */
const policy = new Map(valueOf('Content-Security-Policy').split('; ').map((line) => [line.split(' ')[0], line.split(' ').slice(1)] as const));

describe('security headers', () => {
  it('are on every address', () => {
    expect(rules.map((r) => r.source)).toEqual(['/(.*)']);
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

  it('let the page load and send only to this site', () => {
    const allowed = [...policy.values()].flat();
    expect(allowed.filter((source) => !["'self'", "'none'", "'unsafe-inline'", 'data:'].includes(source))).toEqual([]);
    ['default-src', 'connect-src', 'form-action', 'base-uri'].forEach((name) => expect(policy.get(name)).toEqual(["'self'"]));
    ['object-src', 'frame-src', 'frame-ancestors'].forEach((name) => expect(policy.get(name)).toEqual(["'none'"]));
  });

  it('do not block the inline scripts of Next and the start screen', () => {
    // A hash or a nonce would make browsers ignore 'unsafe-inline'.
    expect(policy.get('script-src')).toEqual(["'self'", "'unsafe-inline'"]);
  });
});
