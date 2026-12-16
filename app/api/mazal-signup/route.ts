import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { parseSignup, rateKey, teamMail, visitorMail, type Mail } from '@/lib/mazalSignup';

export const runtime = 'nodejs';

const NOTIFY_EMAIL = 'gnclub.contactus@gmail.com';
const WINDOW_MS = 10 * 60 * 1000;
// High enough for a room of people on one venue wifi or a mobile carrier's shared address.
const PER_IP = 60;
const PER_ADDRESS = 3;
const ALL_SENDS = 300;

// Best effort, per server instance. Held in memory only.
const hits = new Map<string, number[]>();

function allow(key: string, max: number, now: number): boolean {
  for (const [k, times] of hits) {
    if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= max) return false;
  hits.set(key, [...recent, now]);
  return true;
}

function sameOrigin(req: NextRequest): boolean {
  const site = req.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin';
  const origin = req.headers.get('origin');
  try {
    return origin !== null && new URL(origin).host === req.headers.get('host');
  } catch {
    return false;
  }
}

const fail = (status: number) => NextResponse.json({ ok: false }, { status });

/** Package and live session forms on the homepage (public/brand/index.html). */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return fail(403);

  if (Number(req.headers.get('content-length') ?? '0') > 4096) return fail(413);

  let body: unknown;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return fail(400);
  }
  const parsed = parseSignup(body);
  if (!parsed.ok) return fail(400);
  const signup = parsed.value;
  if (signup.bot) {
    console.warn('[mazal-signup] honeypot filled, submission dropped');
    return NextResponse.json({ ok: true });
  }

  const apiKey = process.env.RESEND_API_KEY;
  // Visitors are emailed directly, so the sandbox sender is not an option here.
  const from = process.env.RESEND_FROM;
  if (!apiKey || !from) {
    console.error('[mazal-signup] RESEND_API_KEY or RESEND_FROM is not set');
    return fail(503);
  }

  const now = Date.now();
  const ip = req.headers.get('x-real-ip') ?? 'unknown';
  if (!allow(`ip:${ip}`, PER_IP, now) || !allow(`to:${rateKey(signup.email)}`, PER_ADDRESS, now) || !allow('all', ALL_SENDS, now)) return fail(429);

  const resend = new Resend(apiKey);
  const send = async (label: string, to: string, mail: Mail): Promise<boolean> => {
    try {
      const { error } = await resend.emails.send({ from, to, replyTo: NOTIFY_EMAIL, ...mail });
      if (error) throw new Error(`${error.name}: ${error.message}`);
      return true;
    } catch (err) {
      console.error(`[mazal-signup] ${label} email failed`, err);
      return false;
    }
  };

  // There is no database: the team email is the record, so it goes first and must succeed
  // before the visitor is told anything was saved.
  if (!(await send('team', NOTIFY_EMAIL, teamMail(signup)))) return fail(502);
  // From here the signup is recorded, so a failed confirmation must not read as "not saved".
  const mailed = await send('visitor', signup.email, visitorMail(signup));
  return NextResponse.json({ ok: true, mailed });
}
