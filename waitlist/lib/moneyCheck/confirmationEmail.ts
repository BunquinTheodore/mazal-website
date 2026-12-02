import { escapeHtml as esc } from '@/lib/escapeHtml';

const LIME = '#C2F032';

/** Fixed wording on purpose: no first name and nothing the visitor typed, so the form cannot be used to mail them text. */
export const CONFIRMATION_SUBJECT = 'Confirm your email for your MAZAL Money Check copy';
export const CONFIRMATION_BUTTON = 'Confirm and send my result';
const LEAD = 'Someone asked for a copy of a MAZAL Money Check result to be sent to this address.';
const IGNORE = 'If that was not you, ignore this email and nothing will be sent.';

export type ConfirmationEmail = {
  confirmUrl: string;
  unsubscribeUrl: string;
  senderName: string;
  businessAddress?: string;
};

export function confirmationText({ confirmUrl, unsubscribeUrl, senderName }: ConfirmationEmail): string {
  return [
    LEAD,
    'Confirm your email and we will send it.',
    '',
    `${CONFIRMATION_BUTTON}: ${confirmUrl}`,
    '',
    IGNORE,
    '',
    `${senderName}, MAZAL`,
    '',
    `You are getting this email because this address was entered in the MAZAL Money Check. Unsubscribe: ${unsubscribeUrl}`,
  ].join('\n');
}

const paragraph = (text: string) =>
  `<p style="margin:0 0 14px 0;font-size:16px;line-height:1.55;color:#d8d8ea;">${esc(text)}</p>`;

/** Table based, inline styled HTML so it renders in Gmail, Outlook and Apple Mail. */
export function confirmationHtml({ confirmUrl, unsubscribeUrl, senderName, businessAddress }: ConfirmationEmail): string {
  const address = businessAddress ? ` &nbsp;|&nbsp; ${esc(businessAddress)}` : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${esc(CONFIRMATION_SUBJECT)}</title></head>
<body style="margin:0;padding:0;background:#02020a;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Confirm your email and we will send your Money Check result.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#02020a;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="560" cellspacing="0" cellpadding="0" style="width:100%;max-width:560px;background:#070611;border:1px solid #1b1a2b;border-radius:20px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#d8d8ea;">
<tr><td style="height:4px;line-height:4px;font-size:0;background:linear-gradient(90deg,#ff8fd0,#b18cff,#6cc4ff,#8cf0e0);">&nbsp;</td></tr>
<tr><td style="padding:32px;">
<div style="font-size:22px;font-weight:700;letter-spacing:6px;color:${LIME};">MAZAL</div>
<h1 style="margin:28px 0 18px 0;font-size:26px;line-height:1.25;color:#ffffff;font-weight:700;">Confirm your email</h1>
${paragraph(LEAD)}
${paragraph('Confirm your email and we will send it.')}
<table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 20px 0;"><tr><td style="background:${LIME};border-radius:999px;"><a href="${esc(confirmUrl)}" style="display:inline-block;padding:15px 30px;font-size:16px;font-weight:700;color:#05060a;text-decoration:none;">${esc(CONFIRMATION_BUTTON)}</a></td></tr></table>
${paragraph(IGNORE)}
<div style="border-top:1px solid #1b1a2b;padding-top:20px;margin-top:10px;">
<div style="font-size:15px;font-weight:700;color:#ffffff;">${esc(senderName)}, MAZAL</div>
<p style="margin:18px 0 0 0;font-size:12px;line-height:1.5;color:#8c8ca6;">You are getting this email because this address was entered in the MAZAL Money Check.<br><a href="${esc(unsubscribeUrl)}" style="color:#d8d8ea;text-decoration:underline;">Unsubscribe</a>${address}</p>
</div>
</td></tr></table>
</td></tr></table></body></html>`;
}
