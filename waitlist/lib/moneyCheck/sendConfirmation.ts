import { confirmUrlOrNull } from '@/lib/confirmToken';
import { sendEmail } from '@/lib/mailer';
import { sendKey } from '@/lib/sendKey';
import { unsubscribeUrlOrNull } from '@/lib/unsubscribeToken';
import { CONFIRMATION_SUBJECT, confirmationHtml, confirmationText, type ConfirmationEmail } from './confirmationEmail';

const DEFAULT_SENDER = 'The MAZAL team';
const LOG_TAG = '[api/check]';
/** Matches the thirty minutes the sheet waits before mailing the same address again. */
const REPEAT_WINDOW_MS = 30 * 60 * 1000;

/**
 * Sends the one fixed confirmation email. Returns true when it was accepted for delivery.
 * A missing setting counts as a failed send. Nothing the visitor typed except the address is used.
 */
export async function sendConfirmationEmail(to: string): Promise<boolean> {
  const confirmUrl = confirmUrlOrNull(LOG_TAG, to);
  const unsubscribeUrl = unsubscribeUrlOrNull(LOG_TAG, to);
  if (!confirmUrl || !unsubscribeUrl) return false;
  const content: ConfirmationEmail = {
    confirmUrl,
    unsubscribeUrl,
    senderName: process.env.MAIL_SENDER_NAME || DEFAULT_SENDER,
    businessAddress: process.env.BUSINESS_ADDRESS,
  };
  const html = confirmationHtml(content);
  return sendEmail({
    logTag: LOG_TAG,
    kind: 'money-check-confirm',
    to,
    subject: CONFIRMATION_SUBJECT,
    html,
    text: confirmationText(content),
    unsubscribeUrl,
    idempotencyKey: sendKey(`confirm-${Math.floor(Date.now() / REPEAT_WINDOW_MS)}`, to),
    localHtml: html,
    isPrivate: true,
  });
}
