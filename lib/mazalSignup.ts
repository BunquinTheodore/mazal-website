/** Validation and email bodies for the homepage package and live session forms. Pure, no I/O. */

const DISCORD_URL = 'https://discord.com/invite/joinmazal';
const PENDING = 'We will email you the day and time.';

export const SESSIONS: Readonly<Record<string, string>> = {
  'beginner workshop, online': PENDING,
  'beginner workshop, in person': PENDING,
  'advanced setup review, online': PENDING,
  'advanced setup review, in person': PENDING,
  '2027 kickoff, january 9': 'January 9, in person and online. You get the venue on January 2.',
};

// The only answers the three question pages can produce. Anything else is dropped.
const ANSWERS = {
  experience: ['beginner', 'i know the basics', 'already trading'],
  holding_back: ["i don't know where to start", 'i keep losing', 'i trade alone'],
  commitment: ["yes, i'm in", "i'll try day 1", 'show me proof first'],
} as const;

export type Signup = {
  kind: 'package' | 'booking';
  email: string;
  session: string;
  experience: string;
  holding_back: string;
  commitment: string;
  bot: boolean;
};

export type Parsed = { ok: true; value: Signup } | { ok: false };

export type Mail = { subject: string; html: string; text: string };

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/;

export function parseSignup(body: unknown): Parsed {
  if (typeof body !== 'object' || body === null) return { ok: false };
  const b = body as Record<string, unknown>;
  const kind = b.kind;
  if (kind !== 'package' && kind !== 'booking') return { ok: false };

  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (email.length > 200 || !EMAIL.test(email)) return { ok: false };

  const session = kind === 'booking' && typeof b.session === 'string' ? b.session : '';
  if (kind === 'booking' && !Object.prototype.hasOwnProperty.call(SESSIONS, session)) return { ok: false };

  const answer = (key: keyof typeof ANSWERS): string => {
    const v = b[key];
    return typeof v === 'string' && (ANSWERS[key] as readonly string[]).includes(v) ? v : '';
  };

  return {
    ok: true,
    value: {
      kind,
      email,
      session,
      experience: answer('experience'),
      holding_back: answer('holding_back'),
      commitment: answer('commitment'),
      bot: Boolean(b.mz_trap),
    },
  };
}

/** One rate limit bucket per inbox: plus tags, and dots in Gmail names, reach the same person. */
export function rateKey(email: string): string {
  const at = email.lastIndexOf('@');
  const domain = email.slice(at + 1);
  const name = email.slice(0, at).split('+')[0];
  return `${domain === 'gmail.com' || domain === 'googlemail.com' ? name.replace(/\./g, '') : name}@${domain}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const FONT = 'font-family:Inter,Arial,sans-serif;';

function shell(heading: string, body: string): string {
  return `<div style="background:#ededed;padding:24px 12px"><table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#fff;border-radius:22px;overflow:hidden"><tr><td style="${FONT}background:#000;color:#fff;padding:34px 32px;font-size:32px;font-weight:700;letter-spacing:-1.2px">mazal</td></tr><tr><td style="${FONT}padding:34px 32px;color:#000;font-size:18px;line-height:1.5"><h1 style="${FONT}margin:0 0 12px;font-size:44px;line-height:1;letter-spacing:-2px">${heading}</h1>${body}<p style="${FONT}margin:34px 0 0;border-top:1px solid #ccc;padding-top:20px;font-size:16px;color:#4d4d4d">You get this because you signed up on our website. Reply "stop" and we take you off the list. Education only, not financial advice. Trading can lose you money. We never ask for passwords, seed phrases or wallet access.</p></td></tr></table></div>`;
}

const button = `<a href="${DISCORD_URL}" style="${FONT}display:block;background:#000;color:#fff;text-align:center;text-decoration:none;font-weight:700;font-size:18px;padding:19px 20px;border-radius:14px">join the discord</a>`;
const STOP = 'Reply "stop" and we take you off the list. Education only, not financial advice.';

export function visitorMail(s: Signup): Mail {
  if (s.kind === 'booking') {
    const when = SESSIONS[s.session];
    return {
      subject: `your seat: ${s.session}`,
      html: shell('your seat is saved.', `<p style="margin:0 0 6px;font-size:22px;font-weight:700">${escapeHtml(s.session)}</p><p style="margin:0 0 22px">${when}</p>${button}`),
      text: `Your seat is saved: ${s.session}\n${when}\n\nDiscord: ${DISCORD_URL}\n\n${STOP}`,
    };
  }
  return {
    subject: 'your free starter mazal package',
    html: shell("you're in.", `<p style="margin:0 0 22px">Start by joining the community. That is where the signals, the live sessions and the giveaways are posted.</p>${button}`),
    text: `You're in.\n\nJoin the Discord: ${DISCORD_URL}\n\n${STOP}`,
  };
}

export function teamMail(s: Signup): Mail {
  const rows: ReadonlyArray<readonly [string, string]> = [
    ['email', s.email],
    ['type', s.kind],
    ['session', s.session],
    ['experience', s.experience],
    ['holding back', s.holding_back],
    ['commitment', s.commitment],
  ];
  const filled = rows.filter(([, v]) => v);
  return {
    subject: s.kind === 'booking' ? `New MAZAL booking: ${s.session}` : 'New MAZAL package signup',
    html: filled.map(([k, v]) => `<p><strong>${k}:</strong> ${escapeHtml(v)}</p>`).join(''),
    text: filled.map(([k, v]) => `${k}: ${v}`).join('\n'),
  };
}
