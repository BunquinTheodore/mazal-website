// The Money Check is a separate Next.js app served under this domain by the
// rewrites in next.config.mjs. Always link to it with a plain <a>, never next/link.
export const CHECK_HREF = '/check';
export const DISCORD_URL = 'https://discord.com/invite/joinmazal';

/**
 * Money Check link that remembers where the visitor came from, so the funnel counts can be split by link.
 * The tag is lowercase letters, digits, hyphen or underscore, up to 30 characters (the quiz app drops anything else).
 */
export const checkHref = (src: string): string => `${CHECK_HREF}?src=${encodeURIComponent(src)}`;
