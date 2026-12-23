import { sendEmail } from '@/lib/mailer';
import { contentKey } from '@/lib/sendKey';
import { unsubscribeUrlOrNull } from '@/lib/unsubscribeToken';
import { resultHtml, resultSubject, resultText, type ResultEmail } from './resultEmail';
import type { EmailResult } from './score';

const DEFAULT_SENDER = 'The MAZAL team';
const DEFAULT_CHANNEL = '#introduce-yourself';
const LOG_TAG = '[api/confirm]';

/**
 * Returns true when the result email was accepted for delivery. A missing setting counts as a failed send.
 * The result holds nothing worked out from the income, so the same page is safe to keep in the local outbox.
 */
export async function sendResultEmail(firstName: string, to: string, result: EmailResult): Promise<boolean> {
  const link = unsubscribeUrlOrNull(LOG_TAG, to);
  if (!link) return false;
  const content: ResultEmail = {
    firstName,
    result,
    unsubscribeUrl: link,
    senderName: process.env.MAIL_SENDER_NAME || DEFAULT_SENDER,
    channel: process.env.DISCORD_RESULT_CHANNEL || DEFAULT_CHANNEL,
    businessAddress: process.env.BUSINESS_ADDRESS,
  };
  const html = resultHtml(content);
  return sendEmail({
    logTag: LOG_TAG,
    kind: 'money-check',
    to,
    subject: resultSubject(firstName),
    html,
    text: resultText(content),
    unsubscribeUrl: content.unsubscribeUrl,
    // A second try after a slow answer must not send the same result twice.
    idempotencyKey: contentKey('result', to, html),
    localHtml: html,
  });
}
