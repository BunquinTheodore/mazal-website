import { escapeHtml } from '@/lib/escapeHtml';
import { sendEmail } from '@/lib/mailer';
import { sendKey } from '@/lib/sendKey';

/** The inbox the team already gets every other form in. */
const TEAM_INBOX = 'gnclub.contactus@gmail.com';

/**
 * The sheet is the only record of a sign-up. When it does not answer, the address goes to the team by email, so
 * nobody is lost and no address ends up in the server logs. Never throws. True when the note was sent.
 */
export async function reportUnsaved(logTag: string, form: 'waitlist' | 'quiz', email: string): Promise<boolean> {
  const text = [
    `The sheet did not answer, so this ${form} sign-up may not be saved:`,
    '',
    email,
    '',
    'The visitor was asked to try again. If the address is not in the sheet by now, add it by hand.',
  ].join('\n');
  const sent = await sendEmail({
    logTag,
    kind: 'unsaved',
    to: TEAM_INBOX,
    subject: `Not saved in the sheet: a ${form} sign-up`,
    text,
    idempotencyKey: sendKey(`unsaved-${form}`, email),
    localHtml: `<pre>${escapeHtml(text)}</pre>`,
  });
  if (!sent) console.error(`${logTag} the team was not told about a sign-up that was not stored`);
  return sent;
}
