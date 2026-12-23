/**
 * Money Check submission. The monthly income is used to work out the result shown on screen,
 * and must never be stored or logged: no log line here may include the body, the submission
 * or the result. The result is not emailed from here: a typed address only gets one short
 * confirmation email, and the result is mailed when the owner of the address confirms (/api/confirm).
 */
import { afterResponse } from '@/lib/afterResponse';
import { countFunnel } from '@/lib/funnel';
import type { CheckResponse } from '@/lib/moneyCheck/api';
import { toLead, type Lead } from '@/lib/moneyCheck/lead';
import { checkLimits } from '@/lib/moneyCheck/limits';
import { buildResult, type MoneyResult } from '@/lib/moneyCheck/score';
import { sendConfirmationEmail } from '@/lib/moneyCheck/sendConfirmation';
import { sanitizeSource } from '@/lib/moneyCheck/source';
import { validateSubmission } from '@/lib/moneyCheck/validation';
import { clientIp } from '@/lib/rateLimit';
import { readJsonObject } from '@/lib/requestBody';
import { isAllowedOrigin, mainSiteOrigins } from '@/lib/requestOrigin';
import { callSheet, SheetNotConfiguredError, type SheetReply } from '@/lib/sheet';
import { reportUnsaved } from '@/lib/teamNote';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const LOG_TAG = '[api/check]';
const MAX_BODY_BYTES = 4 * 1024;
const REJECTED = 'Request rejected.';
const INVALID = 'Invalid request.';
const TOO_MANY = 'Too many attempts. Please wait a few minutes and try again.';
const UNAVAILABLE = 'We could not save your result right now. Please try again in a moment.';

const json = (body: CheckResponse, status = 200, headers?: Record<string, string>) =>
  Response.json(body, { status, headers });
const fail = (error: string, status: number, headers?: Record<string, string>) =>
  json({ ok: false, error }, status, headers);

/** People never see the "company" field, so anything in it came from a bot. */
const isHoneypotFilled = (value: unknown) =>
  typeof value === 'string' ? value.trim() !== '' : value !== undefined && value !== null;

const reasonOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

type Saved = { ok: true; reply: SheetReply } | { ok: false; response: Response };

/** Saves or updates the lead, so a retry reuses its row instead of adding another. */
async function saveLead(lead: Lead): Promise<Saved> {
  try {
    return { ok: true, reply: await callSheet({ action: 'checkUpsert', ...lead }) };
  } catch (err) {
    console.error(`${LOG_TAG} sheet write failed, lead not stored`, reasonOf(err));
    await afterResponse(() => reportUnsaved(LOG_TAG, 'quiz', lead.email));
    return { ok: false, response: fail(UNAVAILABLE, err instanceof SheetNotConfiguredError ? 503 : 502) };
  }
}

async function markEmailed(email: string, emailed: boolean): Promise<void> {
  try {
    await callSheet({ action: 'checkMark', email, emailed });
  } catch (err) {
    console.error(`${LOG_TAG} could not mark confirmation email status`, reasonOf(err));
  }
}

/** About as long as handing an email to Resend takes. */
const aboutAsLong = () => new Promise<void>((resolve) => setTimeout(resolve, 150 + Math.random() * 350));

export async function POST(req: Request) {
  if (!isAllowedOrigin(req, mainSiteOrigins())) return fail(REJECTED, 403);

  const body = await readJsonObject(req, MAX_BODY_BYTES);
  if (!body.ok) return fail(INVALID, body.reason === 'too-large' ? 413 : 400);
  if (isHoneypotFilled(body.data.company)) return fail(REJECTED, 400);

  const parsed = validateSubmission(body.data);
  if (!parsed.ok) return fail(parsed.error, 400);
  const { email, monthlyIncome, currency, answers } = parsed.data;

  const limit = checkLimits(clientIp(req.headers), email);
  if (!limit.allowed) return fail(TOO_MANY, 429, { 'Retry-After': String(limit.retryAfterSec) });

  const result = buildResult({ answers, monthlyIncome, currency });
  const source = sanitizeSource(body.data.src);
  const saved = await saveLead(toLead(parsed.data, result.kind, source));
  if (!saved.ok) return saved.response;

  const response = await respond(email, result, saved.reply);
  // Counted only for a new lead (a retake is not a new result). It never fails or changes the answer.
  if (saved.reply.duplicate !== true) await afterResponse(() => countFunnel('result', source));
  return response;
}

/**
 * Anyone can type any address here, so the answer says nothing about its owner: an address that unsubscribed gets
 * no email, but the same answer in about the same time as any other.
 */
async function respond(email: string, result: MoneyResult, { status, recentlyEmailed }: SheetReply): Promise<Response> {
  // Without a status the sheet script is not the one this site needs, so nobody is mailed and nobody is told so.
  if (status !== 'subscribed' && status !== 'unsubscribed') return json({ ok: true, result, confirmationSent: false });

  // A confirmation sent within the last half hour is not sent again.
  if (status === 'unsubscribed' || recentlyEmailed === true) {
    await aboutAsLong();
    return json({ ok: true, result, confirmationSent: true });
  }
  const confirmationSent = await sendConfirmationEmail(email);
  await afterResponse(() => markEmailed(email, confirmationSent));
  return json({ ok: true, result, confirmationSent });
}
