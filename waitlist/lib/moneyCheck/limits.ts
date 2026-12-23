import { createRateLimiter, type RateLimitResult } from '@/lib/rateLimit';

const WINDOW_MS = 10 * 60 * 1000;
/**
 * Generous: visitors proxied through the main site, or on one mobile carrier, can share an address.
 * Check which client IP arrives through the proxy on a preview deploy before relying on this.
 */
export const PER_IP = 120;
/** Low, so the form cannot be used to flood someone's inbox. */
export const PER_EMAIL = 3;

export const checkIpLimiter = createRateLimiter(PER_IP, WINDOW_MS);
export const checkEmailLimiter = createRateLimiter(PER_EMAIL, WINDOW_MS);

/** Confirm clicks are rare and each one can send an email, so the allowance per address is small. */
export const PER_IP_CONFIRM = 60;
export const PER_EMAIL_CONFIRM = 5;

export const confirmIpLimiter = createRateLimiter(PER_IP_CONFIRM, WINDOW_MS);
export const confirmEmailLimiter = createRateLimiter(PER_EMAIL_CONFIRM, WINDOW_MS);

/** Counted per address, because a mail provider can send the unsubscribe requests of many people from one place. */
export const PER_EMAIL_UNSUBSCRIBE = 10;
export const unsubscribeLimiter = createRateLimiter(PER_EMAIL_UNSUBSCRIBE, WINDOW_MS);

/** Funnel beacons: two per quiz, so this only stops a script from flooding the counters. */
export const PER_IP_EVENT = 300;
export const eventIpLimiter = createRateLimiter(PER_IP_EVENT, WINDOW_MS);

const GMAIL_DOMAINS = new Set(['gmail.com', 'googlemail.com']);

/**
 * One mailbox, one key: lowercase, no +tag in the name, and for Gmail no dots either.
 * Otherwise a few typed variations of one address would get past the per-address limit.
 */
export function emailLimitKey(email: string): string {
  const lowered = email.trim().toLowerCase();
  const at = lowered.lastIndexOf('@');
  if (at < 1) return lowered;
  const isGmail = GMAIL_DOMAINS.has(lowered.slice(at + 1));
  const name = lowered.slice(0, at).split('+')[0];
  return isGmail ? `${name.replaceAll('.', '')}@gmail.com` : `${name}@${lowered.slice(at + 1)}`;
}

/** The client address is checked first, so a blocked client cannot use up another person's email allowance. */
export function checkLimits(ip: string, email: string): RateLimitResult {
  const byIp = checkIpLimiter.check(ip);
  return byIp.allowed ? checkEmailLimiter.check(emailLimitKey(email)) : byIp;
}

/**
 * Confirm attempts are counted per client first. The per address allowance is spent only by a link whose
 * token checked out, so someone guessing tokens cannot use up the real owner's allowance.
 */
export const checkConfirmIp = (ip: string): RateLimitResult => confirmIpLimiter.check(ip);
export const checkConfirmEmail = (email: string): RateLimitResult => confirmEmailLimiter.check(emailLimitKey(email));
