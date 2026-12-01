/**
 * Money Check submission. The monthly income is used to work out the result and the
 * email, and must never be stored or logged: no log line here may include the body,
 * the submission or the result.
 */
import type { CheckResponse } from '@/lib/moneyCheck/api';
import { toLead, type Lead } from '@/lib/moneyCheck/lead';
import { checkLimits } from '@/lib/moneyCheck/limits';
import { buildResult } from '@/lib/moneyCheck/score';
import { sendResultEmail } from '@/lib/moneyCheck/sendResult';
import { validateSubmission } from '@/lib/moneyCheck/validation';
import { clientIp } from '@/lib/rateLimit';
import { readJsonObject } from '@/lib/requestBody';
import { isAllowedOrigin, mainSiteOrigins } from '@/lib/requestOrigin';
import { callSheet, SheetNotConfiguredError } from '@/lib/sheet';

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

/** Returns null once the lead is saved, otherwise the response to send. */
async function saveLead(lead: Lead): Promise<Response | null> {
  try {
    await callSheet({ action: 'checkAdd', ...lead });
    return null;
  } catch (err) {
    // The sheet is the only record of the lead, so log the address to recover it from the server logs.
    console.error('[api/check] sheet write failed, lead not stored', { reason: reasonOf(err), email: lead.email });
    return fail(UNAVAILABLE, err instanceof SheetNotConfiguredError ? 503 : 502);
  }
}

async function markEmailed(email: string, emailed: boolean): Promise<void> {
  try {
    await callSheet({ action: 'checkMark', email, emailed });
  } catch (err) {
    console.error('[api/check] could not mark result email status', reasonOf(err));
  }
}

export async function POST(req: Request) {
  if (!isAllowedOrigin(req, mainSiteOrigins())) return fail(REJECTED, 403);

  const body = await readJsonObject(req, MAX_BODY_BYTES);
  if (!body.ok) return fail(INVALID, body.reason === 'too-large' ? 413 : 400);
  if (isHoneypotFilled(body.data.company)) return fail(REJECTED, 400);

  const parsed = validateSubmission(body.data);
  if (!parsed.ok) return fail(parsed.error, 400);
  const { firstName, email, monthlyIncome, currency, answers } = parsed.data;

  const limit = checkLimits(clientIp(req.headers), email);
  if (!limit.allowed) return fail(TOO_MANY, 429, { 'Retry-After': String(limit.retryAfterSec) });

  const result = buildResult({ answers, monthlyIncome, currency });
  const failure = await saveLead(toLead(parsed.data, result.kind));
  if (failure) return failure;

  const emailed = await sendResultEmail(firstName, email, result);
  await markEmailed(email, emailed);
  return json({ ok: true, result, emailed });
}
