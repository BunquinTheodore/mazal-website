/**
 * Money Check submission. The monthly income is used to work out the result shown on screen,
 * and must never be stored or logged: no log line here may include the body, the submission
 * or the result. The result is not emailed from here: a typed address only gets one short
 * confirmation email, and the result is mailed when the owner of the address confirms (/api/confirm).
 */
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

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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
    // The sheet is the only record of the lead, so log the address to recover it from the server logs.
    console.error('[api/check] sheet write failed, lead not stored', { reason: reasonOf(err), email: lead.email });
    return { ok: false, response: fail(UNAVAILABLE, err instanceof SheetNotConfiguredError ? 503 : 502) };
  }
}

async function markEmailed(email: string, emailed: boolean): Promise<void> {
  try {
    await callSheet({ action: 'checkMark', email, emailed });
  } catch (err) {
    console.error('[api/check] could not mark confirmation email status', reasonOf(err));
  }
}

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

  // Counted only for a new lead (a retake is not a new result). The lead lock is already released here, and the
  // count is awaited (3 second cap inside countFunnel) because serverless cuts off work started without waiting.
  // It never fails or changes the answer.
  const response = await respond(email, result, saved.reply);
  if (saved.reply.duplicate !== true) await countFunnel('result', source);
  return response;
}

async function respond(email: string, result: MoneyResult, reply: SheetReply): Promise<Response> {
  // Only an address known to be subscribed is mailed, and a confirmation sent within the window is not sent again.
  if (reply.status !== 'subscribed') return json({ ok: true, result, confirmationSent: false });
  if (reply.recentlyEmailed === true) return json({ ok: true, result, confirmationSent: true });

  const confirmationSent = await sendConfirmationEmail(email);
  await markEmailed(email, confirmationSent);
  return json({ ok: true, result, confirmationSent });
}
