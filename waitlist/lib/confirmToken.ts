import { siteUrl, signMessage, tokenMatches } from '@/lib/unsubscribeToken';

const MINUTE_MS = 60 * 1000;
/** Long enough for an email that is read on the weekend, short enough that a forgotten one stops working. */
const VALID_FOR_MS = 7 * 24 * 60 * MINUTE_MS;
/** The link stays the same for this long, so a double click on the quiz asks for one email twice, not for two emails. */
const SAME_LINK_MS = 30 * MINUTE_MS;
/** Links from before they had an end date work until here. After it, only links with an end date do. */
export const UNDATED_LINKS_END = Date.UTC(2027, 3, 1);

const TOKEN_RE = /^([0-9a-z]{1,8})-([0-9a-f]{32})$/;

/** The purpose and the colon make this different from the unsubscribe message (the bare address), so neither token can stand in for the other. */
const undatedMessage = (email: string): string => `confirm:${email.toLowerCase()}`;
const datedMessage = (email: string, end: string): string => `confirm-until:${end}:${email.toLowerCase()}`;

/** The end date, in minutes, travels in the token and is part of what is signed. Throws when the signing secret is missing. */
export function confirmToken(email: string, now = Date.now()): string {
  const end = Math.ceil(now / SAME_LINK_MS) * SAME_LINK_MS + VALID_FOR_MS;
  const text = (end / MINUTE_MS).toString(36);
  return `${text}-${signMessage(datedMessage(email, text))}`;
}

export function verifyConfirmToken(email: string, token: string, now = Date.now()): boolean {
  const dated = TOKEN_RE.exec(token);
  if (!dated) return now < UNDATED_LINKS_END && tokenMatches(() => signMessage(undatedMessage(email)), token);
  const [, end, signature] = dated;
  return tokenMatches(() => signMessage(datedMessage(email, end)), signature) && now < parseInt(end, 36) * MINUTE_MS;
}

/** Throws when the signing secret or, outside development, the site URL is missing. */
export const confirmUrl = (email: string): string =>
  `${siteUrl()}/confirm?e=${encodeURIComponent(email)}&t=${confirmToken(email)}`;

/** Like confirmUrl, but a missing setting is logged by name and gives null, so the caller skips the email. */
export function confirmUrlOrNull(logTag: string, email: string): string | null {
  try {
    return confirmUrl(email);
  } catch (err) {
    console.error(`${logTag} email not sent`, err instanceof Error ? err.message : String(err));
    return null;
  }
}
