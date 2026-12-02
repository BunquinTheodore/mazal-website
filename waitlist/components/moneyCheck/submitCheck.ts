/** Sends the finished check to POST /api/check. Never throws. */
import { CHECK_API_PATH, type CheckRequest, type CheckResponse } from '@/lib/moneyCheck/api';
import type { MoneyResult } from '@/lib/moneyCheck/score';

export const GENERIC_ERROR = 'Something went wrong. Please try again.';
export const OFFLINE_ERROR = 'No connection. Check your internet and try again.';
export const TIMEOUT_ERROR = 'That took too long. Please try again.';

/** Longer than the server's worst case: sheet save 12 s, confirmation email 6 s, status mark 12 s. */
const TIMEOUT_MS = 35_000;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

function isMoneyResult(value: unknown): value is MoneyResult {
  if (!isRecord(value)) return false;
  const texts = ['headline', 'intro', 'meaning', 'stepsTitle', 'next'];
  return texts.every((key) => typeof value[key] === 'string') && isTextList(value.numbers) && isTextList(value.steps);
}

/** The response is outside data, so its shape is checked before it is shown. */
export function readResponse(httpOk: boolean, body: unknown): CheckResponse {
  if (!isRecord(body)) return { ok: false, error: GENERIC_ERROR };
  if (httpOk && body.ok === true && isMoneyResult(body.result)) {
    return { ok: true, result: body.result, confirmationSent: body.confirmationSent === true };
  }
  const error = typeof body.error === 'string' && body.error ? body.error : GENERIC_ERROR;
  return { ok: false, error };
}

export async function submitCheck(request: CheckRequest, send: typeof fetch = fetch): Promise<CheckResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await send(CHECK_API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal,
    });
    // A body that is not JSON (a proxy error page) is reported as a general failure.
    const body: unknown = await response.json().catch(() => null);
    return readResponse(response.ok, body);
  } catch {
    // Nothing is logged here: the request holds the person's income and email.
    return { ok: false, error: controller.signal.aborted ? TIMEOUT_ERROR : OFFLINE_ERROR };
  } finally {
    clearTimeout(timer);
  }
}
