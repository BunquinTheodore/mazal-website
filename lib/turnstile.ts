/**
 * Cloudflare Turnstile check for the homepage forms. On only when both keys are set, so the
 * forms keep working until the owner creates a widget.
 */
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export type TurnstileKeys = { siteKey: string; secret: string };

export function turnstileKeys(env: Record<string, string | undefined> = process.env): TurnstileKeys | null {
  const siteKey = env.TURNSTILE_SITE_KEY;
  const secret = env.TURNSTILE_SECRET_KEY;
  return siteKey && secret ? { siteKey, secret } : null;
}

/** Fails closed: a missing token, a refusal or an unreachable verifier all count as not verified. */
export async function verifyTurnstile(
  token: unknown,
  secret: string,
  ip: string | null,
  send: typeof fetch = fetch,
): Promise<boolean> {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set('remoteip', ip);
  try {
    const res = await send(VERIFY_URL, { method: 'POST', body: form, signal: AbortSignal.timeout(8000) });
    const reply = (await res.json()) as { success?: unknown };
    return reply.success === true;
  } catch (err) {
    console.error('[turnstile] verification failed', err instanceof Error ? err.name : 'unknown');
    return false;
  }
}
