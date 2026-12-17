/**
 * Cross site request check for the POST routes. x-forwarded-host is never read:
 * a caller can set it to anything.
 */
import { isDevelopment } from '@/lib/env';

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

const isWebOrigin = (url: URL) => url.protocol === 'https:' || url.protocol === 'http:';

/**
 * Origins of the main site, which serves the Money Check through a Next rewrite,
 * so the browser's Origin differs from the Host this app receives. MAIN_SITE_URL may
 * hold several origins separated by commas. Entries that are not web URLs are ignored.
 */
export function mainSiteOrigins(): string[] {
  const configured = process.env.MAIN_SITE_URL;
  if (!configured) return isDevelopment() ? DEVELOPMENT_MAIN_SITE : PRODUCTION_MAIN_SITE;
  const entries = configured.split(',').map((entry) => entry.trim()).filter(Boolean);
  const urls = entries.map(parseUrl).filter((url): url is URL => url !== null && isWebOrigin(url));
  if (urls.length < entries.length) console.error('[origin] MAIN_SITE_URL has an entry that is not a valid URL, it is ignored');
  return urls.map((url) => url.origin);
}

/** True for requests without an Origin, from this app itself, or from one of the trusted origins. */
export function isAllowedOrigin(req: Request, trustedOrigins: readonly string[] = []): boolean {
  const header = req.headers.get('origin');
  if (!header) return true;
  // Set by the browser and not settable by page scripts. It holds on any host this app is served from
  // (preview deploys, aliases, the main site's rewrite), which a list of hosts cannot.
  if (req.headers.get('sec-fetch-site') === 'same-origin') return true;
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
