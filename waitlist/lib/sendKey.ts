import { createHash } from 'node:crypto';
import { emailLimitKey } from '@/lib/moneyCheck/limits';

const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

/** One key per kind of email and mailbox, so plus tags and Gmail dots do not earn extra copies. */
export const sendKey = (kind: string, email: string): string => `${kind}/${sha256(emailLimitKey(email))}`;

/** One key per exact email, for a message that may differ from one time to the next. */
export const contentKey = (kind: string, email: string, content: string): string => `${kind}/${sha256(`${email}\n${content}`)}`;
