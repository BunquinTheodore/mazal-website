/**
 * The free kit email, sent right after someone claims the free kit, and the look of the
 * lesson emails in emails/series.md. Pure, no I/O.
 */

export const SITE = 'https://www.joinmazal.org';
export const SENDER = 'MAZAL <hello@joinmazal.org>';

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

const SUBJECT = "you're in. here's your free mazal kit";
const PREVIEW = 'Open it, then take 3 steps to unlock signals.';
const KIT = `${SITE}/kit`;
const DISCORD = 'https://discord.gg/joinmazal';

/** The approved welcome email. `stop` is the HTML of the way out. */
const guidePage = (stop: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>${SUBJECT}</title></head>
<body style="margin:0;padding:0;background:#000">
<div style="display:none;max-height:0;overflow:hidden">${PREVIEW}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#000000"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px"><tr><td style="padding:32px 24px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td><img src="${SITE}/mail/kit-logo-mark.png" width="40" alt="" style="display:block"></td><td style="font-family:Inter,Helvetica,Arial,sans-serif;padding-left:8px;font-size:28px;font-weight:700;letter-spacing:-1px;color:#fafafa">mazal</td></tr></table>

<h1 style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:40px;line-height:1.05;letter-spacing:-1.6px;color:#fafafa;margin:32px 0 16px">you're in.<br><span style="color:#8e8e96">here's your&nbsp;free&nbsp;kit.</span></h1>
<p style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;margin:0 0 16px">Hey,</p>
<p style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;margin:0 0 16px">You just did what most people keep putting off. Your kit is packed and ready.</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 32px;border:1px solid #333338;border-radius:16px;border-collapse:separate;background:#0b0b0c"><tr><td style="padding:24px 16px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:22px;font-weight:700;letter-spacing:-.5px;color:#fafafa;padding-bottom:16px">what's included in your kit</td><td align="right" valign="top" style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:15px;color:#a1a1aa;white-space:nowrap">4 items</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td valign="top" width="56" style="padding:16px 0;border-top:1px solid #26262a"><div style="width:56px;height:56px;border-radius:12px;background:#1c1c1f;text-align:center"><img src="${SITE}/mail/kit-indicator.png" width="28" height="28" alt="" style="padding-top:14px"></div></td><td valign="top" style="padding:16px 8px 16px 16px;border-top:1px solid #26262a"><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:17px;font-weight:700;color:#fafafa;line-height:1.3">Advanced Sequential Trading indicator</div><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:15px;color:#b4b4b8;line-height:1.5;margin-top:4px">For TradingView. Numbers the 1 to 9 setup and 1 to 13 countdown, draws support and resistance, marks entry, target and stop, and sends alerts.</div></td><td valign="top" align="right" style="font-family:Inter,Helvetica,Arial,sans-serif;padding:16px 0;border-top:1px solid #26262a;font-size:16px;font-weight:700;color:#fafafa;white-space:nowrap">FREE</td></tr><tr><td valign="top" width="56" style="padding:16px 0;border-top:1px solid #26262a"><div style="width:56px;height:56px;border-radius:12px;background:#1c1c1f;text-align:center"><img src="${SITE}/mail/kit-guides.png" width="28" height="28" alt="" style="padding-top:14px"></div></td><td valign="top" style="padding:16px 8px 16px 16px;border-top:1px solid #26262a"><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:17px;font-weight:700;color:#fafafa;line-height:1.3">Trading guides</div><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:15px;color:#b4b4b8;line-height:1.5;margin-top:4px">How to read the indicator, plan a trade and set your risk.</div></td><td valign="top" align="right" style="font-family:Inter,Helvetica,Arial,sans-serif;padding:16px 0;border-top:1px solid #26262a;font-size:16px;font-weight:700;color:#fafafa;white-space:nowrap">FREE</td></tr><tr><td valign="top" width="56" style="padding:16px 0;border-top:1px solid #26262a"><div style="width:56px;height:56px;border-radius:12px;background:#1c1c1f;text-align:center"><img src="${SITE}/mail/kit-journal.png" width="28" height="28" alt="" style="padding-top:14px"></div></td><td valign="top" style="padding:16px 8px 16px 16px;border-top:1px solid #26262a"><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:17px;font-weight:700;color:#fafafa;line-height:1.3">Trading journal</div><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:15px;color:#b4b4b8;line-height:1.5;margin-top:4px">Log your entry, stop, target, result and reason for every trade.</div></td><td valign="top" align="right" style="font-family:Inter,Helvetica,Arial,sans-serif;padding:16px 0;border-top:1px solid #26262a;font-size:16px;font-weight:700;color:#fafafa;white-space:nowrap">FREE</td></tr><tr><td valign="top" width="56" style="padding:16px 0;border-top:1px solid #26262a"><div style="width:56px;height:56px;border-radius:12px;background:#1c1c1f;text-align:center"><img src="${SITE}/mail/kit-tracker.png" width="28" height="28" alt="" style="padding-top:14px"></div></td><td valign="top" style="padding:16px 8px 16px 16px;border-top:1px solid #26262a"><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:17px;font-weight:700;color:#fafafa;line-height:1.3">Money tracker</div><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:15px;color:#b4b4b8;line-height:1.5;margin-top:4px">See what you put in, what you took out and where you stand.</div></td><td valign="top" align="right" style="font-family:Inter,Helvetica,Arial,sans-serif;padding:16px 0;border-top:1px solid #26262a;font-size:16px;font-weight:700;color:#fafafa;white-space:nowrap">FREE</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #55555c;padding-top:12px;margin-bottom:16px"><tr><td style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:16px;color:#b4b4b8;font-weight:400;padding:4px 0">Items</td><td align="right" style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:16px;color:#b4b4b8;font-weight:400;padding:4px 0">4</td></tr><tr><td style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:24px;color:#fafafa;font-weight:700;padding:4px 0">Total</td><td align="right" style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:24px;color:#fafafa;font-weight:700;padding:4px 0">₱0</td></tr></table>
<a href="${SITE}/kit" style="font-family:Inter,Helvetica,Arial,sans-serif;display:block;text-align:center;font-size:18px;font-weight:700;text-decoration:none;border-radius:12px;padding:16px;border:1px solid #fafafa;background:#fafafa;color:#0a0a0a">open your kit</a></td></tr></table>

<h2 style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:28px;line-height:1.2;letter-spacing:-1px;color:#fafafa;margin:0 0 16px">want the signals too?<br>the guidance of our mentors?<br><span style="color:#8e8e96">be part of the community.</span></h2>
<p style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;margin:0 0 16px">Start in our Discord. Mentors and members are there, and joining is free. Add steps 2 and 3 to unlock the signals.</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td valign="top" width="48" style="padding:16px 0;border-top:1px solid #26262a"><div style="font-family:Inter,Helvetica,Arial,sans-serif;width:32px;height:32px;line-height:32px;text-align:center;border-radius:16px;background:#fafafa;color:#0a0a0a;font-weight:700;font-size:16px">1</div></td><td style="padding:16px 0;border-top:1px solid #26262a"><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:18px;font-weight:700;color:#fafafa;line-height:1.3">Join the Discord</div><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:16px;color:#b4b4b8;line-height:1.5;margin-top:4px">Meet the community. Get mentor guidance, lessons and weekly live sessions.</div></td></tr>
<tr><td valign="top" width="48" style="padding:16px 0;border-top:1px solid #26262a"><div style="font-family:Inter,Helvetica,Arial,sans-serif;width:32px;height:32px;line-height:32px;text-align:center;border-radius:16px;background:#fafafa;color:#0a0a0a;font-weight:700;font-size:16px">2</div></td><td style="padding:16px 0;border-top:1px solid #26262a"><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:18px;font-weight:700;color:#fafafa;line-height:1.3">Sign up on BingX with our code</div><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:16px;color:#b4b4b8;line-height:1.5;margin-top:4px">Use <b style='color:#fafafa'>joinmazal</b> when you create your account.</div></td></tr>
<tr><td valign="top" width="48" style="padding:16px 0;border-top:1px solid #26262a"><div style="font-family:Inter,Helvetica,Arial,sans-serif;width:32px;height:32px;line-height:32px;text-align:center;border-radius:16px;background:#fafafa;color:#0a0a0a;font-weight:700;font-size:16px">3</div></td><td style="padding:16px 0;border-top:1px solid #26262a"><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:18px;font-weight:700;color:#fafafa;line-height:1.3">Post your BingX ID in #verify</div><div style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:16px;color:#b4b4b8;line-height:1.5;margin-top:4px">A moderator gives you access to the signals.</div></td></tr>
</table>
<div style="margin:16px 0 32px"><a href="https://discord.gg/joinmazal" style="font-family:Inter,Helvetica,Arial,sans-serif;display:block;text-align:center;font-size:18px;font-weight:700;text-decoration:none;border-radius:12px;padding:16px;border:1px solid #55555c;background:#000;color:#fafafa">join the discord</a></div>
<p style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;margin:0 0 16px">One question before you go: <b style='color:#fafafa'>what's beating you right now, your entries or your patience?</b> Hit reply and tell me. I read it.</p>

<p style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;color:#D4D4D8;margin:0 0 32px">See you inside,<br>the mazal team</p>

<div style="border-top:1px solid #26262a;padding-top:16px">
<p style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#a1a1aa;margin:0 0 16px">Why is it free? If you trade on BingX with our code, we earn a share of the fees.</p>

<p style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#a1a1aa;margin:0 0 16px">Trading involves risk. Any signal can lose. Only trade what you can afford to lose. Not financial advice. We never ask for your password, seed phrase or wallet.</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px"><tr><td style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:14px;letter-spacing:.8px;color:#a1a1aa">POWERED BY <b style="color:#fafafa">GN VENTURES</b></td><td align="right" style="white-space:nowrap"><a href="https://discord.gg/joinmazal" style="display:inline-block;margin-left:16px"><img src="${SITE}/mail/kit-discord.png" width="24" height="24" alt="Discord" style="border:0"></a><a href="https://facebook.com/joinmazal" style="display:inline-block;margin-left:16px"><img src="${SITE}/mail/kit-facebook.png" width="24" height="24" alt="Facebook" style="border:0"></a><a href="https://instagram.com/joinmazal" style="display:inline-block;margin-left:16px"><img src="${SITE}/mail/kit-instagram.png" width="24" height="24" alt="Instagram" style="border:0"></a><a href="https://x.com/joinmazal" style="display:inline-block;margin-left:16px"><img src="${SITE}/mail/kit-x.png" width="24" height="24" alt="X" style="border:0"></a></td></tr></table>

<p style="font-family:Inter,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.55;color:#8e8e96;margin:24px 0 0">You got this because you asked for the kit at joinmazal.org.<br><a href="${SITE}/privacy" style="color:#a1a1aa">Privacy</a> &nbsp; ${stop}</p>

</div></td></tr></table>
</td></tr></table>
</body></html>`;

const guideText = (stop: string) => `you're in. here's your free kit.

Hey,
You just did what most people keep putting off. Your kit is packed and ready.

What's included in your kit, 4 items, all free:
1. Advanced Sequential Trading indicator. For TradingView. Numbers the 1 to 9 setup and 1 to 13 countdown, draws support and resistance, marks entry, target and stop, and sends alerts.
2. Trading guides. How to read the indicator, plan a trade and set your risk.
3. Trading journal. Log your entry, stop, target, result and reason for every trade.
4. Money tracker. See what you put in, what you took out and where you stand.
Total: ₱0

Open your kit: ${KIT}

Want the signals too? The guidance of our mentors? Be part of the community.
Start in our Discord. Mentors and members are there, and joining is free. Add steps 2 and 3 to unlock the signals.
1. Join the Discord. Meet the community. Get mentor guidance, lessons and weekly live sessions.
2. Sign up on BingX with our code. Use joinmazal when you create your account.
3. Post your BingX ID in #verify. A moderator gives you access to the signals.
Join the Discord: ${DISCORD}

One question before you go: what's beating you right now, your entries or your patience? Hit reply and tell me. I read it.

See you inside,
the mazal team

Why is it free? If you trade on BingX with our code, we earn a share of the fees.
Trading involves risk. Any signal can lose. Only trade what you can afford to lose. Not financial advice.
We never ask for your password, seed phrase or wallet.

POWERED BY GN VENTURES
https://facebook.com/joinmazal
https://instagram.com/joinmazal
https://x.com/joinmazal

You got this because you asked for the kit at joinmazal.org.
Privacy: ${SITE}/privacy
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
