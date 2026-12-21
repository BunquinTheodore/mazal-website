import type { Metadata } from 'next';
import Mark from '@/components/Mark';
import ConfirmPanel from '@/components/moneyCheck/ConfirmPanel';
import { verifyConfirmToken } from '@/lib/confirmToken';
import { validateEmail } from '@/lib/validation';
import '../check/check.css';

export const metadata: Metadata = {
  title: 'Confirm your email | MAZAL',
  robots: { index: false, follow: false },
};
// The link holds a personal token, so the page is never cached or shared between visitors.
export const dynamic = 'force-dynamic';

type Params = { e?: string | string[]; t?: string | string[] };

const single = (value: string | string[] | undefined): string => (typeof value === 'string' ? value : '');

/** The token is checked here only to choose the screen. Nothing is confirmed until the button posts. */
function readLink({ e, t }: Params): { email: string; token: string } | null {
  const email = validateEmail(single(e));
  const token = single(t);
  if (!email.ok || !token) return null;
  try {
    return verifyConfirmToken(email.email, token) ? { email: email.email, token } : null;
  } catch {
    return null;
  }
}

function BadLink() {
  return (
    <div className="mc-step mc-narrow mc-centered">
      <h1 className="mc-title">
        That link did <span className="grad">not work.</span>
      </h1>
      <p className="mc-sub">It may be incomplete or out of date. Take the Money Check again to get a new one.</p>
      <a className="pill-btn mc-submit" href="/check">Take the Money Check</a>
    </div>
  );
}

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<Params> }) {
  const link = readLink(await searchParams);
  return (
    <main className="page mc-page">
      <div className="aurora" aria-hidden="true"><i /></div>
      <header className="top">
        <Mark className="top-mark" title="MAZAL" />
      </header>
      <div className="mc">{link ? <ConfirmPanel email={link.email} token={link.token} /> : <BadLink />}</div>
    </main>
  );
}
