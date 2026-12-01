import { createRateLimiter, type RateLimitResult } from '@/lib/rateLimit';

const WINDOW_MS = 10 * 60 * 1000;
/**
 * Generous: visitors proxied through the main site, or on one mobile carrier, can share an address.
 * Check which client IP arrives through the proxy on a preview deploy before relying on this.
 */
const PER_IP = 120;
/** Low, so the form cannot be used to flood someone's inbox. */
const PER_EMAIL = 3;

export const checkIpLimiter = createRateLimiter(PER_IP, WINDOW_MS);
export const checkEmailLimiter = createRateLimiter(PER_EMAIL, WINDOW_MS);

/** The address is checked first, so a blocked client cannot use up another person's email allowance. */
export function checkLimits(ip: string, email: string): RateLimitResult {
  const byIp = checkIpLimiter.check(ip);
  return byIp.allowed ? checkEmailLimiter.check(email) : byIp;
}
