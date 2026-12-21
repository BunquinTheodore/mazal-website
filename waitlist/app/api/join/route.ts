import { sendEmail } from '@/lib/mailer';
import { clientIp, registerLimiter } from '@/lib/rateLimit';
import { readJsonObject } from '@/lib/requestBody';
import { isAllowedOrigin } from '@/lib/requestOrigin';
import { sendKey } from '@/lib/sendKey';
import { callSheet, SheetNotConfiguredError } from '@/lib/sheet';
import { unsubscribeUrlOrNull } from '@/lib/unsubscribeToken';
import { validateEmail } from '@/lib/validation';
import { WELCOME_SUBJECT, welcomeHtml, welcomeText } from '@/lib/welcomeEmail';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 2 * 1024;
const SOURCE = 'waitlist teaser';
const UNAVAILABLE = 'We could not save your spot right now. Please try again in a moment.';

type Envelope = { ok: boolean; error?: string };
const json = (body: Envelope, status = 200, headers?: Record<string, string>) =>
  Response.json(body, { status, headers });

/** Returns true when the welcome email was accepted by Resend. Never throws: the signup is already saved. */
async function sendWelcome(email: string): Promise<boolean> {
  const link = unsubscribeUrlOrNull('[api/join]', email);
  if (!link) return false;
  const html = welcomeHtml(link, process.env.BUSINESS_ADDRESS);
  return sendEmail({
    logTag: '[api/join]',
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
    // Answered like a new signup, so the form does not reveal who is already on the list.
    if (saved.duplicate) return json({ ok: true });
  } catch (err) {
    // The sheet is the only record of the signup, so log the address to recover it from the server logs.
    console.error('[api/join] sheet write failed, signup not stored', {
      reason: err instanceof Error ? err.message : String(err),
      email: parsed.email,
    });
    return json({ ok: false, error: UNAVAILABLE }, err instanceof SheetNotConfiguredError ? 503 : 502);
  }

  const emailed = await sendWelcome(parsed.email);
  try {
    await callSheet({ action: 'mark', email: parsed.email, emailed });
  } catch (err) {
    console.error('[api/join] could not mark welcome email status', err instanceof Error ? err.message : err);
  }
  return json({ ok: true });
}
