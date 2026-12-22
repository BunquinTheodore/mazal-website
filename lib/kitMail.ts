/**
 * The kit email, sent right after someone claims the free kit, and the look it shares with the
 * lesson emails in emails/series.md. Pure, no I/O.
 */

export const SITE = 'https://www.joinmazal.org';
export const SENDER = 'MAZAL <hello@joinmazal.org>';

const DISCORD = 'https://discord.gg/joinmazal';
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

const plain = (md: string) =>
  md
    .replace(/^!\[.*\n+/, '')
    .replace(/^### /gm, '')
    .replace(/\*\*\[([^\]]+)\]\(([^)]+)\)\*\*|\[([^\]]+)\]\(([^)]+)\)/g, (_, a, b, c, d) => `${a ?? c}: ${b ?? d}`)
    .replace(/\*\*?|`| →/g, '');

const SUBJECT = 'your free trading/investing kit is here. open this first.';
const PREVIEW = "tools, Discord access and 14 lessons most traders wish they'd had sooner.";
const RISK = 'Trading involves risk. Nothing here is financial advice.';

const KIT = `![](../public/mail/gift.jpg)

Hi,

You're in. Before anything else, here's what's waiting for you.

### your tools

The Mazal Trading Kit has a position calculator, a trade journal and a stats dashboard: the three things most traders skip and later wish they hadn't.

- [Trading Kit for your phone](${SHEET_PHONE})
- [Trading Kit for your computer](${SHEET_COMPUTER})

Press Make a copy when it opens, so you can edit your own version.

### your discord

This is where the real learning happens: free trade breakdowns, live sessions and people who trade the way you're learning to.

**[join the discord](${DISCORD})**

### your 14 free lessons

Each one takes about three minutes and stands on its own, so start with whatever's costing you most right now:
- **The basics:** spot and futures, leverage, liquidation, orders, fees
- **Risk:** the 2% rule, position sizing, where to put your stop, risk to reward
- **Mindset:** your trading plan, losing streaks, the traps after a loss
- **Your system:** building one, and measuring if it works

[Browse them all →](${SITE}/lessons)

### your perks

Partner discounts, merch drops, meetups and early event access always land first in #announcements and #events.

One question before you go: **what's the one thing about trading you'd love to finally understand?** Hit reply. I read these.

MAZAL
joinmazal.org · @joinmazal`;

export type KitMail = { from: string; subject: string; html: string; text: string; headers?: Record<string, string> };

/** `listId` is the person's id on the mailing list. Without it the email asks for a reply instead of offering the link. */
export function kitMail(listId: string | null): KitMail {
  const stop = listId
    ? { html: `<a href="${SITE}/stop?c=${listId}" style="color:#d4d4d8">Stop these emails</a>`, text: `Stop these emails: ${SITE}/stop?c=${listId}` }
    : { html: 'Reply "stop" and we take you off the list.', text: 'Reply "stop" and we take you off the list.' };
  return {
    from: SENDER,
    subject: SUBJECT,
    html: mailPage({ subject: SUBJECT, preview: PREVIEW, heading: 'your free kit is here.', body: KIT, risk: RISK, stop: stop.html }),
    text: `your free kit is here.\n\n${plain(KIT)}\n\n${RISK} We never ask for your password, seed phrase or wallet.\nYou signed up at joinmazal.org. ${stop.text}`,
    // Gives Gmail and others their own unsubscribe button.
    headers: listId ? { 'List-Unsubscribe': `<${SITE}/api/stop?c=${listId}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined,
  };
}
