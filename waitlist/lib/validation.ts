/** Plain ASCII, the way mail servers take an address, and never starting with a character that a spreadsheet reads as a formula. */
const EMAIL_RE = /^(?![=+-])[a-z0-9!#$%&*+/=?^_`{|}~.-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])$/;
const MAX_EMAIL_LENGTH = 254;

export type EmailResult = { ok: true; email: string } | { ok: false; error: string };

/** Normalises (trim, lowercase) and validates one email address. */
export function validateEmail(input: unknown): EmailResult {
  if (typeof input !== 'string') return { ok: false, error: 'Enter your email address.' };
  const email = input.trim().toLowerCase();
  if (!email) return { ok: false, error: 'Enter your email address.' };
  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(email)) {
    return { ok: false, error: 'That email does not look right. Check it and try again.' };
  }
  return { ok: true, email };
}

/**
 * The address in a link we signed. It is only tidied, not judged by the rule above: the signature proves the link is
 * ours, and somebody who joined under an older rule must still be able to use it.
 */
export function emailFromLink(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const email = input.trim().toLowerCase();
  // No address has a colon. The other signed messages do, so one kind of link can never stand in for another.
  return email && email.length <= MAX_EMAIL_LENGTH && !email.includes(':') ? email : null;
}
