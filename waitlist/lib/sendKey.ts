import { createHash } from 'node:crypto';
import { emailLimitKey } from '@/lib/moneyCheck/limits';

/** One key per kind of email and mailbox, so plus tags and Gmail dots do not earn extra copies. */
export const sendKey = (kind: string, email: string): string =>
  `${kind}/${createHash('sha256').update(emailLimitKey(email)).digest('hex')}`;
