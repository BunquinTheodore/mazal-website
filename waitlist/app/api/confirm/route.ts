/**
 * Confirms an address from the link in the confirmation email, then sends the full result email once.
 * POST only: mail scanners open links with GET, and that must never confirm anything. The result is
 * rebuilt from the saved answers, so it holds no figure worked out from the income. No log line here
 * may include the address, the token or the body.
 */
import { verifyConfirmToken } from '@/lib/confirmToken';
import { countFunnel } from '@/lib/funnel';
import type { ConfirmOutcome, ConfirmResponse } from '@/lib/moneyCheck/api';
import { checkConfirmEmail, checkConfirmIp } from '@/lib/moneyCheck/limits';
import { sanitizeSource } from '@/lib/moneyCheck/source';
import { buildEmailResult, type ResultKind } from '@/lib/moneyCheck/score';
import { sendResultEmail } from '@/lib/moneyCheck/sendResult';
import { parseAnswers } from '@/lib/moneyCheck/validation';
import { clientIp, type RateLimitResult } from '@/lib/rateLimit';
import { readJsonObject } from '@/lib/requestBody';
import { isAllowedOrigin, mainSiteOrigins } from '@/lib/requestOrigin';
import { callSheet, SheetNotConfiguredError, type SheetReply } from '@/lib/sheet';
import { validateEmail } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 1024;
const REJECTED = 'Request rejected.';
const INVALID = 'Invalid request.';
const BAD_LINK = 'This link did not work. Take the Money Check again to get a new one.';
const TOO_MANY = 'Too many attempts. Please wait a few minutes and try again.';
const UNAVAILABLE = 'We could not confirm your email right now. Please try again in a moment.';
const NOT_SENT = 'We could not send your copy right now. Please try again in a moment.';
const RESULT_KINDS: readonly string[] = ['invest', 'investor', 'income'];

const json = (body: ConfirmResponse, status = 200, headers?: Record<string, string>) =>
  Response.json(body, { status, headers });
const fail = (error: string, status: number, headers?: Record<string, string>) =>
  json({ ok: false, error }, status, headers);
const done = (outcome: ConfirmOutcome) => json({ ok: true, outcome });

const reasonOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

const tooMany = (limit: RateLimitResult) => fail(TOO_MANY, 429, { 'Retry-After': String(limit.retryAfterSec) });

type Confirmed = { ok: true; reply: SheetReply } | { ok: false; response: Response };

/** Marks the row and reads back what the result email needs, in one step, so two clicks cannot both send. */
async function markConfirmed(email: string, confirmed: boolean): Promise<Confirmed> {
  try {
    return { ok: true, reply: await callSheet({ action: 'checkConfirm', email, confirmed }) };
  } catch (err) {
    console.error('[api/confirm] sheet update failed', reasonOf(err));
    return { ok: false, response: fail(UNAVAILABLE, err instanceof SheetNotConfiguredError ? 503 : 502) };
  }
}

/** Puts the row back to not confirmed after a failed send, so the person can try the link again. */
async function undoConfirmed(email: string): Promise<void> {
  try {
    await callSheet({ action: 'checkConfirm', email, confirmed: false });
  } catch (err) {
    console.error('[api/confirm] could not undo the confirmation', reasonOf(err));
  }
}

/** The sheet's answer is outside data, so it is checked before an email is built from it. */
function emailInputs(reply: SheetReply) {
  const answers = parseAnswers(reply.answers);
  const kind = reply.result;
  if (!answers || typeof reply.firstName !== 'string' || !reply.firstName) return null;
  if (typeof kind !== 'string' || !RESULT_KINDS.includes(kind)) return null;
  return { firstName: reply.firstName, result: buildEmailResult(kind as ResultKind, answers) };
}

async function sendResult(email: string, reply: SheetReply): Promise<boolean> {
  const inputs = emailInputs(reply);
  return inputs !== null && (await sendResultEmail(inputs.firstName, email, inputs.result));
}

export async function POST(req: Request) {
  if (!isAllowedOrigin(req, mainSiteOrigins())) return fail(REJECTED, 403);

  const body = await readJsonObject(req, MAX_BODY_BYTES);
  if (!body.ok) return fail(INVALID, body.reason === 'too-large' ? 413 : 400);
  const parsed = validateEmail(body.data.email);
  const token = body.data.token;
  if (!parsed.ok || typeof token !== 'string') return fail(BAD_LINK, 400);
  const { email } = parsed;

  const byIp = checkConfirmIp(clientIp(req.headers));
  if (!byIp.allowed) return tooMany(byIp);
  if (!verifyConfirmToken(email, token)) return fail(BAD_LINK, 400);
  const byEmail = checkConfirmEmail(email);
  if (!byEmail.allowed) return tooMany(byEmail);

  const confirmed = await markConfirmed(email, true);
  if (!confirmed.ok) return confirmed.response;
  const { reply } = confirmed;
  if (reply.status === 'unsubscribed') return done('unsubscribed');
  if (reply.alreadyConfirmed === true) return done('already');

  if (await sendResult(email, reply)) {
    // Awaited, with the 3 second cap inside countFunnel: on serverless a count started without waiting is
    // cut off when the response is sent. It never fails or changes the answer.
    await countFunnel('confirmed', sanitizeSource(reply.source));
    return done('sent');
  }
  await undoConfirmed(email);
  return fail(NOT_SENT, 502);
}
