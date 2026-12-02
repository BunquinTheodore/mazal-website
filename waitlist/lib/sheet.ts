/**
 * Google Sheet access through a small Apps Script web app bound to the sheet
 * (see apps-script/Code.gs). The script holds the sheet permission, so this site
 * needs only the web app URL and a shared secret, never Google credentials.
 * Only when NODE_ENV is 'development' and neither variable is set do records go to .data/ instead.
 */
import { isDevelopment } from '@/lib/env';
import type { FunnelEvent } from '@/lib/funnel';
import { callLocalSheet } from '@/lib/localSheet';
import type { Lead } from '@/lib/moneyCheck/lead';

export type SheetAction =
  | { action: 'add'; email: string; source: string }
  | { action: 'mark'; email: string; emailed: boolean }
  | ({ action: 'checkUpsert' } & Lead)
  | { action: 'checkMark'; email: string; emailed: boolean }
  | { action: 'checkConfirm'; email: string; confirmed: boolean }
  | { action: 'unsubscribe'; email: string }
  | { action: 'funnel'; event: FunnelEvent; source: string };

export type SheetStatus = 'subscribed' | 'unsubscribed';

/** status and recentlyEmailed are filled in by checkUpsert. checkConfirm fills in status and, for a subscribed address, the rest. */
export type SheetReply = {
  ok: boolean;
  duplicate?: boolean;
  error?: string;
  status?: SheetStatus;
  /** True when the address was sent its confirmation email less than thirty minutes ago. */
  recentlyEmailed?: boolean;
  /** checkConfirm: true when the row was already confirmed before this call. */
  alreadyConfirmed?: boolean;
  /** checkConfirm: what the result email needs. Never the income, which is not stored. */
  firstName?: string;
  result?: string;
  answers?: string[];
  /** checkConfirm: the source tag stored on the lead. */
  source?: string;
};

export class SheetNotConfiguredError extends Error {}

const TIMEOUT_MS = 12_000;
const ALLOWED_WEBHOOK_HOSTS = new Set(['script.google.com', 'script.googleusercontent.com']);

/** The secret travels in the request body, so only an https Apps Script address may receive it. */
function assertTrustedWebhook(url: string): void {
  let parsed: URL | null = null;
  try {
    parsed = new URL(url);
  } catch {
    // Handled below with the other refusals.
  }
  if (parsed?.protocol === 'https:' && ALLOWED_WEBHOOK_HOSTS.has(parsed.hostname)) return;
  throw new SheetNotConfiguredError('SHEETS_WEBHOOK_URL must be an https URL on script.google.com or script.googleusercontent.com');
}

export async function callSheet(payload: SheetAction): Promise<SheetReply> {
  const url = process.env.SHEETS_WEBHOOK_URL;
  const secret = process.env.SHEETS_WEBHOOK_SECRET;
  if (!url && !secret && isDevelopment()) return callLocalSheet(payload);
  if (!url || !secret) throw new SheetNotConfiguredError('SHEETS_WEBHOOK_URL or SHEETS_WEBHOOK_SECRET is not set');
  if (!isDevelopment()) assertTrustedWebhook(url);

  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, secret }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Sheet webhook HTTP ${res.status}`);
  const reply = (await res.json()) as SheetReply;
  if (!reply.ok) throw new Error(`Sheet webhook rejected: ${reply.error ?? 'unknown'}`);
  return reply;
}
