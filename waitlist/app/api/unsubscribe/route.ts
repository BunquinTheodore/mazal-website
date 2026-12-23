/**
 * Stops the emails to one address, from a link only we can sign. Opening the link leads to a page with a button and
 * changes nothing, because mail scanners open every link. The button (page=1) and the unsubscribe button of the
 * mail app itself (RFC 8058) both POST here. No log line here may include the address or the token.
 */
import { emailLimitKey, unsubscribeLimiter } from '@/lib/moneyCheck/limits';
import { callSheet } from '@/lib/sheet';
import { verifyEmailToken } from '@/lib/unsubscribeToken';
import { emailFromLink } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** The address of the next page stays relative, so it is always on the host the visitor is on. */
const goTo = (path: string) => new Response(null, { status: 303, headers: { Location: path, 'Cache-Control': 'no-store' } });
const FAILED = '/unsubscribed?error=1';

function readLink(params: URLSearchParams): { email: string; token: string } | null {
  const email = emailFromLink(params.get('e'));
  const token = params.get('t');
  return email && token && verifyEmailToken(email, token) ? { email, token } : null;
}

async function unsubscribe(email: string): Promise<boolean> {
  if (!unsubscribeLimiter.check(emailLimitKey(email)).allowed) return false;
  try {
    await callSheet({ action: 'unsubscribe', email });
    return true;
  } catch (err) {
    console.error('[api/unsubscribe] failed', err instanceof Error ? err.message : err);
    return false;
  }
}

export function GET(req: Request) {
  const link = readLink(new URL(req.url).searchParams);
  return goTo(link ? `/unsubscribe?${new URLSearchParams({ e: link.email, t: link.token })}` : FAILED);
}

export async function POST(req: Request) {
  const params = new URL(req.url).searchParams;
  const link = readLink(params);
  const done = link !== null && (await unsubscribe(link.email));
  if (params.has('page')) return goTo(done ? '/unsubscribed' : FAILED);
  // Mail apps expect a plain answer, not a page.
  return new Response(null, { status: done ? 204 : link ? 502 : 400 });
}
