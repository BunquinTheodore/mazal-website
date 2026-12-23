import { afterResponse } from '@/lib/afterResponse';
import { sendEmail } from '@/lib/mailer';
import { clientIp, registerLimiter } from '@/lib/rateLimit';
import { readJsonObject } from '@/lib/requestBody';
import { isAllowedOrigin } from '@/lib/requestOrigin';
import { sendKey } from '@/lib/sendKey';
import { callSheet, SheetNotConfiguredError } from '@/lib/sheet';
import { reportUnsaved } from '@/lib/teamNote';
import { unsubscribeUrlOrNull } from '@/lib/unsubscribeToken';
import { validateEmail } from '@/lib/validation';
import { WELCOME_SUBJECT, welcomeHtml, welcomeText } from '@/lib/welcomeEmail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const LOG_TAG = '[api/join]';
const MAX_BODY_BYTES = 2 * 1024;
const SOURCE = 'waitlist teaser';
const UNAVAILABLE = 'We could not save your spot right now. Please try again in a moment.';

type Envelope = { ok: boolean; error?: string };
const json = (body: Envelope, status = 200, headers?: Record<string, string>) =>
  Response.json(body, { status, headers });

/** Returns true when the welcome email was accepted by Resend. Never throws: the signup is already saved. */
async function sendWelcome(email: string): Promise<boolean> {
  const link = unsubscribeUrlOrNull(LOG_TAG, email);
  if (!link) return false;
  const html = welcomeHtml(link, process.env.BUSINESS_ADDRESS);
  return sendEmail({
    logTag: LOG_TAG,
    kind: 'welcome',
    to: email,
    subject: WELCOME_SUBJECT,
    html,
    text: welcomeText(link),
    unsubscribeUrl: link,
    idempotencyKey: sendKey('welcome', email),
    localHtml: html,
  });
}

/** Sends the welcome email and keeps in the sheet whether it went out. */
async function welcome(email: string): Promise<void> {
  const emailed = await sendWelcome(email);
  try {
    await callSheet({ action: 'mark', email, emailed });
  } catch (err) {
    console.error(`${LOG_TAG} could not mark welcome email status`, err instanceof Error ? err.message : err);
  }
}

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) return json({ ok: false, error: 'Request rejected.' }, 403);

  const read = await readJsonObject(req, MAX_BODY_BYTES);
  if (!read.ok) return json({ ok: false, error: 'Invalid request.' }, 400);
  const body = read.data;

  const honeypot = body.company;
  if (typeof honeypot === 'string' && honeypot.trim() !== '') return json({ ok: true });

  const parsed = validateEmail(body.email);
  if (!parsed.ok) return json({ ok: false, error: parsed.error }, 400);

  const limit = registerLimiter.check(clientIp(req.headers));
  if (!limit.allowed) {
    return json(
      { ok: false, error: 'Too many attempts. Please wait a few minutes and try again.' },
      429,
      { 'Retry-After': String(limit.retryAfterSec) },
    );
  }

  try {
    const saved = await callSheet({ action: 'add', email: parsed.email, source: SOURCE });
    // Someone who is already on the list gets the same answer, just as fast, so the form does not reveal who is on it.
    if (!saved.duplicate) await afterResponse(() => welcome(parsed.email));
    return json({ ok: true });
  } catch (err) {
    console.error(`${LOG_TAG} sheet write failed, signup not stored`, err instanceof Error ? err.message : String(err));
    await afterResponse(() => reportUnsaved(LOG_TAG, 'waitlist', parsed.email));
    return json({ ok: false, error: UNAVAILABLE }, err instanceof SheetNotConfiguredError ? 503 : 502);
  }
}
