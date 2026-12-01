import { sendEmail } from '@/lib/mailer';
import { unsubscribeUrl } from '@/lib/unsubscribeToken';
import { resultHtml, resultSubject, resultText, type ResultEmail } from './resultEmail';
import type { MoneyResult } from './score';

const DEFAULT_SENDER = 'The MAZAL team';
const DEFAULT_CHANNEL = '#introduce-yourself';
const HIDDEN = 'Income figures are left out of local copies.';

/** The first number line and the meaning quote amounts worked out from the income. */
const withoutIncomeFigures = (result: MoneyResult): MoneyResult => ({
  ...result,
  numbers: [HIDDEN, result.numbers[1], result.numbers[2]],
  meaning: HIDDEN,
});

/** Returns true when the result email was accepted for delivery. */
export function sendResultEmail(firstName: string, to: string, result: MoneyResult): Promise<boolean> {
  const content: ResultEmail = {
    firstName,
    result,
    unsubscribeUrl: unsubscribeUrl(to),
    senderName: process.env.MAIL_SENDER_NAME || DEFAULT_SENDER,
    channel: process.env.DISCORD_RESULT_CHANNEL || DEFAULT_CHANNEL,
    businessAddress: process.env.BUSINESS_ADDRESS,
  };
  return sendEmail({
    logTag: '[api/check]',
    kind: 'money-check',
    to,
    subject: resultSubject(firstName),
    html: resultHtml(content),
    text: resultText(content),
    unsubscribeUrl: content.unsubscribeUrl,
    localHtml: resultHtml({ ...content, result: withoutIncomeFigures(result) }),
    isPrivate: true,
  });
}
