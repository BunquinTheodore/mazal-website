/**
 * Anonymous funnel beacons from the quiz page: "start" (pressed Start the Money Check) and "gate"
 * (reached the email step). The body is just {event, src}. No income, address or person id is ever
 * sent or kept, and the client address is used only for the in-memory rate limit. The answer is
 * always 204 or a short generic error, and a failed count never reaches the browser.
 */
import { BROWSER_EVENTS, countBrowserEvent, type FunnelEvent } from '@/lib/funnel';
import { eventIpLimiter } from '@/lib/moneyCheck/limits';
import { sanitizeSource } from '@/lib/moneyCheck/source';
import { clientIp } from '@/lib/rateLimit';
import { readJsonObject } from '@/lib/requestBody';
import { isAllowedOrigin, mainSiteOrigins } from '@/lib/requestOrigin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 512;

const refuse = (status: number) => new Response(null, { status });

const isBrowserEvent = (value: unknown): value is FunnelEvent =>
  typeof value === 'string' && (BROWSER_EVENTS as readonly string[]).includes(value);

export async function POST(req: Request) {
  try {
    if (!isAllowedOrigin(req, mainSiteOrigins())) return refuse(403);

    const body = await readJsonObject(req, MAX_BODY_BYTES);
    if (!body.ok) return refuse(body.reason === 'too-large' ? 413 : 400);
    if (!isBrowserEvent(body.data.event)) return refuse(400);
    if (!eventIpLimiter.check(clientIp(req.headers)).allowed) return refuse(429);

    await countBrowserEvent(body.data.event, sanitizeSource(body.data.src));
    return refuse(204);
  } catch {
    // Nothing from the request is logged, so there is nothing to say beyond a generic refusal.
    return refuse(400);
  }
}
