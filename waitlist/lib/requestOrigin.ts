/**
 * Cross site request check for the POST routes. x-forwarded-host is never read:
 * a caller can set it to anything.
 */
import { isProduction } from '@/lib/env';

const DEVELOPMENT_MAIN_SITE = ['http://localhost:3001'];
const PRODUCTION_MAIN_SITE = ['https://www.joinmazal.org', 'https://joinmazal.org'];

const parseUrl = (value: string | undefined | null): URL | null => {
  if (!value) return null;
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

/**
 * Origins of the main site, which serves the Money Check through a Next rewrite,
 * so the browser's Origin differs from the Host this app receives.
 */
export function mainSiteOrigins(): string[] {
  const configured = process.env.MAIN_SITE_URL;
  if (!configured) return isProduction() ? PRODUCTION_MAIN_SITE : DEVELOPMENT_MAIN_SITE;
  const url = parseUrl(configured);
  if (url) return [url.origin];
  console.error('[origin] MAIN_SITE_URL is not a valid URL, so no main site origin is allowed');
  return [];
}

/** True for requests without an Origin, from this app itself, or from one of the trusted origins. */
export function isAllowedOrigin(req: Request, trustedOrigins: readonly string[] = []): boolean {
  const header = req.headers.get('origin');
  if (!header) return true;
  const origin = parseUrl(header);
  if (!origin) return false;
  if (trustedOrigins.includes(origin.origin)) return true;
  const ownHosts = [
    parseUrl(req.url)?.host,
    req.headers.get('host'),
    parseUrl(process.env.NEXT_PUBLIC_SITE_URL)?.host,
  ];
  return ownHosts.some((host) => Boolean(host) && host === origin.host);
}
