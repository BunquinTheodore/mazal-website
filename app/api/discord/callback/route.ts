import { NextRequest, NextResponse } from 'next/server';
import { CALLBACK_PATH, INVITE_URL, STATE_COOKIE, joinConfig, joinServer, stateIsValid, type JoinResult } from '@/lib/discordJoin';
import { allow } from '@/lib/signupGuard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Higher than the form limit: a full venue can share one wifi address.
const PER_IP = 200;

/** Discord sends the visitor back here after Authorize or Cancel. */
export async function GET(req: NextRequest) {
  const config = joinConfig();
  if (!config) return NextResponse.redirect(INVITE_URL);

  const show = (result: JoinResult) => {
    // Relative, so the visitor always stays on the site they are on.
    const res = new NextResponse(null, { status: 307, headers: { Location: `/discord?result=${result}`, 'Cache-Control': 'no-store' } });
    res.cookies.set(STATE_COOKIE, '', { path: '/api/discord', maxAge: 0 });
    return res;
  };

  const query = req.nextUrl.searchParams;
  if (!stateIsValid(query.get('state'), req.cookies.get(STATE_COOKIE)?.value, config.clientSecret)) return show('expired');
  if (query.get('error') === 'access_denied') return show('cancelled');
  const code = query.get('code');
  if (!code) return show('error');
  if (!allow(`discord:${req.headers.get('x-real-ip') ?? 'unknown'}`, Date.now(), PER_IP)) return show('error');

  const redirectUri = new URL(CALLBACK_PATH, req.nextUrl.origin).toString();
  return show(await joinServer(config, code, redirectUri));
}
