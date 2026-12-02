/** Sends the confirm click to POST /api/confirm. Never throws. */
import { CONFIRM_API_PATH, type ConfirmRequest, type ConfirmResponse } from '@/lib/moneyCheck/api';

export const CONFIRM_GENERIC_ERROR = 'Something went wrong. Please try again.';
export const CONFIRM_OFFLINE_ERROR = 'No connection. Check your internet and try again.';
export const CONFIRM_TIMEOUT_ERROR = 'That took too long. Please try again.';

/** Longer than the server's worst case: sheet update 12 s, email 6 s, undo 12 s. */
const TIMEOUT_MS = 35_000;
const OUTCOMES = ['sent', 'already', 'unsubscribed'] as const;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** The response is outside data, so its shape is checked before it is shown. */
export function readConfirmResponse(httpOk: boolean, body: unknown): ConfirmResponse {
  if (!isRecord(body)) return { ok: false, error: CONFIRM_GENERIC_ERROR };
  const outcome = OUTCOMES.find((known) => known === body.outcome);
  if (httpOk && body.ok === true && outcome) return { ok: true, outcome };
  const error = typeof body.error === 'string' && body.error ? body.error : CONFIRM_GENERIC_ERROR;
  return { ok: false, error };
}

export async function submitConfirm(request: ConfirmRequest, send: typeof fetch = fetch): Promise<ConfirmResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await send(CONFIRM_API_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: controller.signal,
    });
    const body: unknown = await response.json().catch(() => null);
    return readConfirmResponse(response.ok, body);
  } catch {
    // Nothing is logged here: the request holds the person's address and link token.
    return { ok: false, error: controller.signal.aborted ? CONFIRM_TIMEOUT_ERROR : CONFIRM_OFFLINE_ERROR };
  } finally {
    clearTimeout(timer);
  }
}
