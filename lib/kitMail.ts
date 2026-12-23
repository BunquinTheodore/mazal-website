/**
 * The free guide email, sent right after someone claims the free package, and the look of the
 * lesson emails in emails/series.md. Pure, no I/O.
 */

export const SITE = 'https://www.joinmazal.org';
export const SENDER = 'MAZAL <hello@joinmazal.org>';

// "/copy" gives each person their own copy. The originals stay untouched.
const SHEET_PHONE = 'https://docs.google.com/spreadsheets/d/1mOEC0Zyhi-00n9R4Efhti00vfSrYHBy-NzOcpVcqEig/copy';
const SHEET_COMPUTER = 'https://docs.google.com/spreadsheets/d/16XPMYkUNJwU-FgKw1QCh-BJNMbMjMRPpqM8WcSGhMQY/copy';

const FONT = 'font-family:Helvetica,Arial,sans-serif;';
const TEXT = `${FONT}margin:18px 0 0;font-size:18px;line-height:1.5;color:#d4d4d8`;
const TITLE = `${FONT}margin:0;font-size:44px;line-height:1.04;letter-spacing:-2px;font-weight:700;color:#ffffff`;
const SECTION = `${FONT}margin:46px 0 0;font-size:28px;line-height:1.1;letter-spacing:-1px;font-weight:700;color:#ffffff`;
const ROW = `${FONT}border-top:1px solid #333333;padding:15px 0;font-size:18px;line-height:1.4;color:#ffffff`;
const TABLE = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"';

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const inline = (s: string) =>
  escapeHtml(s)
    .replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, '<a href="$2" style="color:#ffffff;font-weight:700">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b style="color:#ffffff">$1</b>')
    .replace(/`([^`]+)`/g, '<b style="color:#ffffff">$1</b>')
    .replace(/\*([^*]+)\*/g, '<i>$1</i>');

const image = (alt: string, file: string) =>
  `<img src="${SITE}/mail/${file}" width="600" alt="${escapeHtml(alt)}" style="display:block;width:100%;height:auto;border:0">`;

function listRow(line: string): string {
  const item = line.replace(/^- /, '');
  const link = /^\[([^\]]+)\]\((https:[^)]+)\)$/.exec(item);
  if (!link) return `<tr><td style="${ROW}">${inline(item)}</td></tr>`;
  const [, label, url] = link;
  return `<tr><td style="${ROW};font-weight:700">${escapeHtml(label)}</td><td align="right" style="${ROW};font-weight:700"><a href="${url}" style="color:#ffffff">open</a></td></tr>`;
}

/** One block of the small Markdown set the emails use: heading, image, button, list or paragraph. */
function block(md: string): string {
  const picture = /^(\[)?!\[([^\]]*)\]\(\.\.\/public\/mail\/([^)]+)\)(?:\]\((https:[^)]+)\))?$/.exec(md);
  if (picture) {
    const img = image(picture[2], picture[3]);
    return `<div style="margin:28px -26px 0">${picture[4] ? `<a href="${picture[4]}">${img}</a>` : img}</div>`;
  }
  const button = /^\*\*\[([^\]]+)\]\((https:[^)]+)\)\*\*$/.exec(md);
  if (button) {
    return `${TABLE} style="margin:30px 0 0"><tr><td align="center" bgcolor="#ffffff" style="border-radius:16px"><a href="${button[2]}" style="${FONT}display:block;color:#000000;text-decoration:none;font-weight:700;font-size:20px;letter-spacing:-.4px;padding:21px 16px;border-radius:16px">${escapeHtml(button[1])}</a></td></tr></table>`;
  }
  if (md.startsWith('### ')) {
    const [first, ...label] = md.slice(4).split('\n');
    // A number gets the big style, words get the section style.
    if (!/^[\d$₱]/.test(first)) return `<h2 style="${SECTION}">${inline(first)}</h2>`;
    return `<p style="${FONT}margin:26px 0 0;font-size:72px;line-height:1;letter-spacing:-4px;font-weight:700;color:#ffffff">${inline(first)}</p><p style="${FONT}margin:8px 0 0;font-size:18px;color:#a1a1aa">${inline(label.join(' '))}</p>`;
  }
  const lines = md.split('\n');
  const isRow = (l: string) => /^(- |\d+\. )/.test(l);
  const words = lines.filter((l) => !isRow(l));
  const rows = lines.filter(isRow);
  return (
    (words.length ? `<p style="${TEXT}">${words.map(inline).join('<br>')}</p>` : '') +
    (rows.length ? `${TABLE} style="margin:20px 0 0">${rows.map(listRow).join('')}</table>` : '')
  );
}

export type Page = { subject: string; preview: string; heading: string; body: string; risk: string; stop: string };

/** Wraps an email's text in the approved dark design. `stop` is the HTML of the sentence that ends the emails. */
export function mailPage({ subject, preview, heading, body, risk, stop }: Page): string {
  const blocks = body.trim().split(/\n{2,}/);
  const hero = /^!\[([^\]]*)\]\(\.\.\/public\/mail\/([^)]+)\)$/.exec(blocks[0]);
  if (hero) blocks.shift();
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${escapeHtml(subject)}</title></head><body style="margin:0;padding:0;background:#000000"><div style="display:none;max-height:0;overflow:hidden;color:#000000">${escapeHtml(preview)}</div>${TABLE} bgcolor="#000000"><tr><td align="center">${TABLE} style="max-width:600px"><tr><td style="padding:30px 26px 24px"><a href="${SITE}"><img src="${SITE}/mail/logo.png" width="124" height="34" alt="mazal" style="display:block;border:0"></a></td></tr>${hero ? `<tr><td>${image(hero[1], hero[2])}</td></tr>` : ''}<tr><td style="padding:${hero ? 30 : 8}px 26px 44px"><h1 style="${TITLE}">${escapeHtml(heading)}</h1>${blocks.map(block).join('')}<p style="${FONT}margin:46px 0 0;border-top:1px solid #333333;padding-top:22px;font-size:16px;line-height:1.5;color:#a1a1aa">${escapeHtml(risk)} We never ask for your password, seed phrase or wallet.<br><br>You signed up at joinmazal.org. ${stop}</p></td></tr></table></td></tr></table></body></html>`;
}

const RISK = 'Trading involves risk. Nothing here is financial advice.';
const SUBJECT = '[⚠ TAKE ACTION] Your Investing Free Guide';
const PREVIEW = 'Hii!!! Your free guide to investing is ready!';
/** Where "Open my free guide" goes. */
const GUIDE = `${SITE}/lessons`;
// Its own invite, so Discord counts who came from this email.
const GUIDE_DISCORD = 'https://discord.gg/GejkfqTcNw';

/** The approved welcome email. `stop` is the HTML of the way out. */
const guidePage = (stop: string) => `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${SUBJECT}</title>
<style>
:root{color-scheme:dark}
body{margin:0;padding:0;background:#000000}
@media (max-width:620px){
.px{padding-left:22px!important;padding-right:22px!important}
.btn,.btn td{width:100%!important}
}
</style>
</head>
<body style="margin:0;padding:0;background:#000000">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#000000">${PREVIEW}${'&#8199;&#65279;&#847; '.repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000" style="background:#000000"><tr><td align="center">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#0A0A0A" style="max-width:600px;background:#0A0A0A">
<tr><td bgcolor="#000000"><img src="${SITE}/mail/free-guide.png" width="600" alt="Free Investing Guide from Mazal" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:24px;font-weight:700;color:#FAFAFA"></td></tr>
<tr><td class="px" style="padding:36px 40px;"><h1 style="margin:0 0 20px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:30px;line-height:1.12;font-weight:700;letter-spacing:-0.035em;color:#FAFAFA">Your free guide to investing is ready!</h1><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;">Hii!!! Mazi here.</p><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;">I’ve put together these resources to help you get started, find what’s missing, and know what to do next. You can go through them at your own pace. Happy investing!!! 🤍</p><table role="presentation" class="btn" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 0"><tr><td align="center" bgcolor="#FAFAFA" style="border-radius:12px;border:1px solid #FAFAFA;background:#FAFAFA"><a href="${GUIDE}" target="_blank" style="display:block;padding:16px 28px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:20px;font-weight:700;letter-spacing:-0.01em;color:#0A0A0A;text-decoration:none;border-radius:12px">Open my free guide</a></td></tr></table><p style="margin:22px 0 0;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#A1A1AA">Also yours, the Mazal Trading Kit: <a href="${SHEET_PHONE}" style="color:#FAFAFA">for your phone</a> or <a href="${SHEET_COMPUTER}" style="color:#FAFAFA">for your computer</a>. Press Make a copy when it opens.</p></td></tr>
<tr><td class="px" style="padding:36px 40px;border-top:1px solid #242427;"><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;margin-bottom:8px;">Bakit free? We’re doing this kasi, in this economy,</p><h2 style="margin:0 0 16px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:28px;line-height:1.15;font-weight:700;letter-spacing:-0.03em;color:#FAFAFA">SKILLS NA TALAGA ANG LABANAN sa industry.</h2><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;">Most importantly, investing skills.</p><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;">Kasi karamihan ng Pinoy ay puro all in, parang nag-iiscatter lang na inaasa sa hope at dasal. Hindi to easy journey. It’s EASY MONEY and EASY SUNOG.</p><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;margin-bottom:0;">Gusto namin matuto ka the right way, hindi ung GRIDBOT na iinvest ka tas kikita ka na. Walang ganon baks! 😄</p></td></tr>
<tr><td class="px" style="padding:36px 40px;border-top:1px solid #242427;"><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;">We do this initiative of teaching people what other people pay for, pero maaccess mo for free. Ayaw namin ng course hoarders.</p><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;margin-bottom:6px;">My only request?</p><h2 style="margin:0 0 20px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:34px;line-height:1.15;font-weight:700;letter-spacing:-0.03em;color:#FAFAFA">OPEN IT AND LEARN.</h2><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;margin-bottom:0;">Para hindi ka na ma-scam ng mga fake trading gurus, gridbot, or any ponzi THE SAME WAY AGAIN.</p></td></tr>
<tr><td class="px" style="padding:36px 40px;border-top:1px solid #242427;"><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;">Meanwhile, chika chika muna tayo sa Discord at mag-observe ka.</p><table role="presentation" class="btn" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 0"><tr><td align="center" bgcolor="#0A0A0A" style="border-radius:12px;border:1px solid #4A4A50;background:#0A0A0A"><a href="${GUIDE_DISCORD}" target="_blank" style="display:block;padding:16px 28px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:20px;font-weight:700;letter-spacing:-0.01em;color:#FAFAFA;text-decoration:none;border-radius:12px">Join the Discord</a></td></tr></table><p style="margin:0 0 18px;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;margin:30px 0 0;">See you inside,<br><strong style="color:#FAFAFA;font-weight:700">Mazi</strong></p></td></tr>
<tr><td class="px" style="padding:26px 40px 40px;border-top:1px solid #242427;font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#A1A1AA">You got this email because you asked for the free guide from Mazal Trading Academy.<br>${RISK} We never ask for your password, seed phrase or wallet.<br>
<a href="${SITE}/" style="color:#A1A1AA;text-decoration:underline">joinmazal.org</a> &nbsp; <a href="${SITE}/privacy" style="color:#A1A1AA;text-decoration:underline">Privacy</a> &nbsp; ${stop}</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`;

const guideText = (stop: string) => `Your free guide to investing is ready!

Hii!!! Mazi here.

I’ve put together these resources to help you get started, find what’s missing, and know what to do next. You can go through them at your own pace. Happy investing!!! 🤍

Open my free guide: ${GUIDE}

Also yours, the Mazal Trading Kit. Press Make a copy when it opens.
For your phone: ${SHEET_PHONE}
For your computer: ${SHEET_COMPUTER}

Bakit free? We’re doing this kasi, in this economy,
SKILLS NA TALAGA ANG LABANAN sa industry.

Most importantly, investing skills.

Kasi karamihan ng Pinoy ay puro all in, parang nag-iiscatter lang na inaasa sa hope at dasal. Hindi to easy journey. It’s EASY MONEY and EASY SUNOG.

Gusto namin matuto ka the right way, hindi ung GRIDBOT na iinvest ka tas kikita ka na. Walang ganon baks! 😄

We do this initiative of teaching people what other people pay for, pero maaccess mo for free. Ayaw namin ng course hoarders.

My only request?
OPEN IT AND LEARN.

Para hindi ka na ma-scam ng mga fake trading gurus, gridbot, or any ponzi THE SAME WAY AGAIN.

Meanwhile, chika chika muna tayo sa Discord at mag-observe ka.
Join the Discord: ${GUIDE_DISCORD}

See you inside,
Mazi

You got this email because you asked for the free guide from Mazal Trading Academy.
${RISK} We never ask for your password, seed phrase or wallet.
${SITE} · Privacy: ${SITE}/privacy
${stop}`;

export type KitMail = { from: string; subject: string; html: string; text: string; headers?: Record<string, string> };

/** `listId` is the person's id on the mailing list. Without it the email asks for a reply instead of offering the link. */
export function kitMail(listId: string | null): KitMail {
  const stop = listId
    ? { html: `<a href="${SITE}/stop?c=${listId}" style="color:#A1A1AA;text-decoration:underline">Unsubscribe</a>`, text: `Unsubscribe: ${SITE}/stop?c=${listId}` }
    : { html: 'Reply "stop" and we take you off the list.', text: 'Reply "stop" and we take you off the list.' };
  return {
    from: SENDER,
    subject: SUBJECT,
    html: guidePage(stop.html),
    text: guideText(stop.text),
    // Gives Gmail and others their own unsubscribe button.
    headers: listId ? { 'List-Unsubscribe': `<${SITE}/api/stop?c=${listId}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined,
  };
}
