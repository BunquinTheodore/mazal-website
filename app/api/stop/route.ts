import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { isListId, leaveList, orNull } from '@/lib/mailingList';
import { allow } from '@/lib/signupGuard';

export const runtime = 'nodejs';

// The address stays relative: the site's security rules block a form that ends on another host name.
const goTo = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path } });

async function stop(req: NextRequest, id: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !allow(`stop:${req.headers.get('x-real-ip') ?? 'unknown'}`, Date.now(), 60)) return false;
  return (await orNull(leaveList(new Resend(apiKey).contacts, id))) ?? false;
}

/** Stops the emails. Used by the button on /stop (page=1) and by the mail app's own unsubscribe button. */
export async function POST(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('c');
  const done = isListId(id) && (await stop(req, id));
  // Mail apps expect a plain answer, not a redirect.
  if (!req.nextUrl.searchParams.has('page')) return NextResponse.json({ ok: done }, { status: done ? 200 : 400 });
  return goTo(done ? '/stop?done=1' : `/stop?failed=1&c=${encodeURIComponent(id ?? '')}`);
}

/** Mail apps without one-click support open the link instead. That must never unsubscribe by itself. */
export function GET(req: NextRequest) {
  return goTo(`/stop?c=${encodeURIComponent(req.nextUrl.searchParams.get('c') ?? '')}`);
}
