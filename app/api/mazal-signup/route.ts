import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { kitMail } from '@/lib/kitMail';
import { joinList, orNull, retry, startSeries } from '@/lib/mailingList';
import { listAddress, parseSignup, rateKey, seatMail, teamMail, type Mail } from '@/lib/mazalSignup';
import { allow, errorName, idempotencyKey, readCapped } from '@/lib/signupGuard';
import { turnstileKeys, verifyTurnstile } from '@/lib/turnstile';

export const runtime = 'nodejs';
// Room for the retries when Resend is busy.
export const maxDuration = 30;

const NOTIFY_EMAIL = 'gnclub.contactus@gmail.com';
// Best effort, per server instance and ten minutes.
// High enough for a room of people on one venue wifi or a mobile carrier's shared address.
const PER_IP = 60;
const PER_ADDRESS = 3;
const ALL_SENDS = 300;
const MAX_BODY_BYTES = 4096;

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

/** Tells the homepage whether to run the human check before posting. The site key is public. */
export function GET() {
  return NextResponse.json({ siteKey: turnstileKeys()?.siteKey ?? '' }, { headers: { 'Cache-Control': 'no-store' } });
}

/** Package and live session forms on the homepage (public/brand/index.html). */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return fail(403);

  let body: unknown;
  try {
    const bytes = await readCapped(req, MAX_BODY_BYTES);
    if (bytes === null) return fail(413);
    body = JSON.parse(bytes.toString('utf8'));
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

  const realIp = req.headers.get('x-real-ip');
  const turnstile = turnstileKeys();
  // parseSignup has already refused anything that is not an object.
  if (turnstile && !(await verifyTurnstile((body as Record<string, unknown>).turnstile, turnstile.secret, realIp))) {
    return fail(403);
  }

  const now = Date.now();
  const limits = [
    [`signup-ip:${realIp ?? 'unknown'}`, PER_IP],
    [`signup-to:${rateKey(signup.email)}`, PER_ADDRESS],
    ['signup-all', ALL_SENDS],
  ] as const;
  if (!limits.every(([key, max]) => allow(key, now, max))) return fail(429);

  const resend = new Resend(apiKey);
  // The keys are held by Resend for 24 hours and shared by every server instance, unlike the limits above.
  const send = async (label: string, to: string, mail: Mail & { from?: string; headers?: Record<string, string> }, key: string): Promise<boolean> => {
    try {
      const { error } = await retry(() => resend.emails.send({ from, to, replyTo: NOTIFY_EMAIL, ...mail }, { idempotencyKey: key }));
      // The key was used before, for the same inbox spelled differently, or is in use right now. Either way the email is there.
      if (!error || error.name === 'invalid_idempotent_request' || error.name === 'concurrent_idempotent_requests') return true;
      throw error;
    } catch (err) {
      console.error(`[mazal-signup] ${label} email failed: ${errorName(err)}`);
      return false;
    }
  };

  // There is no database. The team email and, for the kit, the mailing list are the record,
  // so one of them must succeed before the visitor is told anything was saved.
  const wantsKit = signup.kind === 'package';
  const inbox = wantsKit ? listAddress(signup.email) : null;
  const [told, listId] = await Promise.all([
    send('team', NOTIFY_EMAIL, teamMail(signup), idempotencyKey('mazal-team', signup)),
    inbox ? orNull(joinList(resend.contacts, signup.email, inbox)) : null,
  ]);
  if (!told && !listId) return fail(502);
  // From here the signup is recorded, so a failed confirmation must not read as "not saved".
  // One confirmation per inbox and session a day, however the address is written.
  // The kit with a stop link differs from the one without, and Resend refuses a used key with new content.
  const visitorKey = idempotencyKey(wantsKit ? 'mazal-kit' : 'mazal-visitor', [rateKey(signup.email), signup.kind, signup.session, ...(listId ? ['listed'] : [])]);
  const [mailed] = await Promise.all([
    send('visitor', signup.email, wantsKit ? kitMail(listId) : seatMail(signup), visitorKey),
    // Starts the lesson emails, when they are switched on in Resend (docs/email-automation.md).
    listId ? orNull(startSeries(resend.events, listId)) : null,
  ]);
  return NextResponse.json({ ok: true, mailed });
}
