import { confirmUrlOrNull } from '@/lib/confirmToken';
import { deliver } from '@/lib/mailer';
import { sendKey } from '@/lib/sendKey';
import { unsubscribeUrlOrNull } from '@/lib/unsubscribeToken';
import { CONFIRMATION_SUBJECT, confirmationHtml, confirmationText, type ConfirmationEmail } from './confirmationEmail';

const DEFAULT_SENDER = 'The MAZAL team';
const LOG_TAG = '[api/check]';
/**
 * One inbox gets at most this many confirmation emails in 24 hours, whoever asks and however the address is spelled.
 * Each email takes one of the numbered keys, and Resend remembers those for a day, for all servers together.
 */
export const CONFIRMATIONS_PER_DAY = 3;

/**
 * Sends the one fixed confirmation email. Returns true when it was accepted for delivery, or when the inbox already
 * has all of today's. A missing setting counts as a failed send. Nothing the visitor typed except the address is used.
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
  for (let nth = 1; nth <= CONFIRMATIONS_PER_DAY; nth += 1) {
    const delivery = await deliver({
      logTag: LOG_TAG,
      kind: 'money-check-confirm',
      to,
      subject: CONFIRMATION_SUBJECT,
      html,
      text: confirmationText(content),
      unsubscribeUrl,
      idempotencyKey: sendKey(`confirm-${nth}`, to),
      localHtml: html,
    });
    if (delivery !== 'used') return delivery === 'sent';
  }
  return true;
}
