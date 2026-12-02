import { siteUrl, signMessage, tokenMatches } from '@/lib/unsubscribeToken';

/** Different from the unsubscribe message (the bare address), so neither token can stand in for the other. */
const PURPOSE = 'confirm:';

const messageFor = (email: string): string => `${PURPOSE}${email.toLowerCase()}`;

/** Throws when the signing secret is missing, like the unsubscribe token. */
export const confirmToken = (email: string): string => signMessage(messageFor(email));

export const verifyConfirmToken = (email: string, token: string): boolean =>
  tokenMatches(() => confirmToken(email), token);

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
