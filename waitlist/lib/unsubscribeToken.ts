import { createHmac, timingSafeEqual } from 'node:crypto';
import { isDevelopment } from '@/lib/env';
import { webOrigin } from '@/lib/requestOrigin';

/** Public on purpose. It only lets unsubscribe links work on a development machine. */
const DEVELOPMENT_SECRET = 'local-development-only-unsubscribe-secret';
const DEVELOPMENT_SITE_URL = 'http://localhost:3008';

const secret = (): string => process.env.UNSUBSCRIBE_SECRET || (isDevelopment() ? DEVELOPMENT_SECRET : '');

/** The address of this app for links in email. Throws outside development when it is not set. */
export const siteUrl = (): string => {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    const origin = webOrigin(configured);
    if (origin) return origin;
    throw new Error('NEXT_PUBLIC_SITE_URL is not a web address, so no link can be built');
  }
  if (isDevelopment()) return DEVELOPMENT_SITE_URL;
  throw new Error('NEXT_PUBLIC_SITE_URL is not set, so no link can be built');
};

/**
 * HMAC of a message under the signing secret. Every kind of link signs a different message
 * (see confirmToken.ts), so a token made for one purpose never verifies for another.
 */
export function signMessage(message: string): string {
  const key = secret();
  if (!key) throw new Error('UNSUBSCRIBE_SECRET is not set, so links cannot be signed');
  return createHmac('sha256', key).update(message).digest('hex').slice(0, 32);
}

/** Constant time comparison of an expected token with a given one. False when there is no secret or token. */
export function tokenMatches(expected: () => string, token: string): boolean {
  if (!secret() || !token) return false;
  const a = Buffer.from(expected());
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Signs an email so an unsubscribe link cannot be forged for someone else's address. It never expires: every old email must keep a working way out. */
export const signEmail = (email: string): string => signMessage(email.toLowerCase());

export const verifyEmailToken = (email: string, token: string): boolean => tokenMatches(() => signEmail(email), token);

/** Throws when the signing secret or, outside development, the site URL is missing. */
export const unsubscribeUrl = (email: string): string =>
  `${siteUrl()}/api/unsubscribe?e=${encodeURIComponent(email)}&t=${signEmail(email)}`;

/** Like unsubscribeUrl, but a missing setting is logged by name and gives null, so the caller skips the email. */
export function unsubscribeUrlOrNull(logTag: string, email: string): string | null {
  try {
    return unsubscribeUrl(email);
  } catch (err) {
    console.error(`${logTag} email not sent`, err instanceof Error ? err.message : String(err));
    return null;
  }
}
