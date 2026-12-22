import { NextRequest, NextResponse } from 'next/server';
import { CALLBACK_PATH, INVITE_URL, STATE_COOKIE, STATE_SECONDS, authorizeUrl, joinConfig, newState } from '@/lib/discordJoin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Sends the visitor to Discord's own Authorize page. */
export function GET(req: NextRequest) {
  const config = joinConfig();
  if (!config) return NextResponse.redirect(INVITE_URL);

  const state = newState(config.clientSecret);
  const redirectUri = new URL(CALLBACK_PATH, req.nextUrl.origin).toString();
  const res = NextResponse.redirect(authorizeUrl(config, redirectUri, state));
  res.headers.set('Cache-Control', 'no-store');
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.nextUrl.protocol === 'https:',
    path: '/api/discord',
    maxAge: STATE_SECONDS,
  });
  return res;
}
