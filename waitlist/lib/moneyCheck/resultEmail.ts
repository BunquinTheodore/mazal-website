import { escapeHtml as esc } from '@/lib/escapeHtml';
import { SITE } from '@/lib/site';
import type { MoneyResult } from './score';

const LIME = '#C2F032';

export type ResultEmail = {
  firstName: string;
  result: MoneyResult;
  unsubscribeUrl: string;
  senderName: string;
  channel: string;
  businessAddress?: string;
};

export const resultSubject = (firstName: string) => `Your Money Check result, ${firstName}`;

const afterJoin = (channel: string) =>
  `When you join, tell us your result in ${channel}. Someone from the team will point you to the right lesson.`;

export function resultText({ firstName, result, unsubscribeUrl, senderName, channel }: ResultEmail): string {
  return [
    `Hi ${firstName},`,
    '',
    `Your Money Check result: ${result.headline}`,
    '',
    ...result.numbers,
    '',
    result.stepsTitle.toUpperCase(),
    ...result.steps,
    '',
    `The lessons for that step are in our free Discord: ${SITE.discord}`,
    afterJoin(channel),
    '',
    `${senderName}, MAZAL`,
    '',
    `You are getting this email because you took the MAZAL Money Check. Unsubscribe: ${unsubscribeUrl}`,
  ].join('\n');
}

const paragraph = (text: string) =>
  `<p style="margin:0 0 14px 0;font-size:16px;line-height:1.55;color:#d8d8ea;">${esc(text)}</p>`;

/** Table based, inline styled HTML so it renders in Gmail, Outlook and Apple Mail. */
export function resultHtml({
  firstName,
  result,
  unsubscribeUrl,
  senderName,
  channel,
  businessAddress,
}: ResultEmail): string {
  const address = businessAddress ? ` &nbsp;|&nbsp; ${esc(businessAddress)}` : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${esc(resultSubject(firstName))}</title></head>
<body style="margin:0;padding:0;background:#02020a;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(result.headline)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#02020a;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="560" cellspacing="0" cellpadding="0" style="width:100%;max-width:560px;background:#070611;border:1px solid #1b1a2b;border-radius:20px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#d8d8ea;">
<tr><td style="height:4px;line-height:4px;font-size:0;background:linear-gradient(90deg,#ff8fd0,#b18cff,#6cc4ff,#8cf0e0);">&nbsp;</td></tr>
<tr><td style="padding:32px;">
<div style="font-size:22px;font-weight:700;letter-spacing:6px;color:${LIME};">MAZAL</div>
<p style="margin:28px 0 8px 0;font-size:16px;color:#d8d8ea;">Hi ${esc(firstName)}, your Money Check result:</p>
<h1 style="margin:0 0 22px 0;font-size:30px;line-height:1.2;color:#ffffff;font-weight:700;">${esc(result.headline)}</h1>
${result.numbers.map(paragraph).join('')}
<div style="font-size:13px;font-weight:700;letter-spacing:2px;color:${LIME};margin:24px 0 10px 0;">${esc(result.stepsTitle.toUpperCase())}</div>
${result.steps.map(paragraph).join('')}
${paragraph('The lessons for that step are in our free Discord.')}
<table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 20px 0;"><tr><td style="background:${LIME};border-radius:999px;"><a href="${esc(SITE.discord)}" style="display:inline-block;padding:15px 30px;font-size:16px;font-weight:700;color:#05060a;text-decoration:none;">Join the free Discord</a></td></tr></table>
${paragraph(afterJoin(channel))}
<div style="border-top:1px solid #1b1a2b;padding-top:20px;margin-top:10px;">
<div style="font-size:15px;font-weight:700;color:#ffffff;">${esc(senderName)}, MAZAL</div>
<p style="margin:18px 0 0 0;font-size:12px;line-height:1.5;color:#8c8ca6;">You are getting this email because you took the MAZAL Money Check.<br><a href="${esc(unsubscribeUrl)}" style="color:#d8d8ea;text-decoration:underline;">Unsubscribe</a>${address}</p>
</div>
</td></tr></table>
</td></tr></table></body></html>`;
}
