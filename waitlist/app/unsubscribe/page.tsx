import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Mark from '@/components/Mark';
import { verifyEmailToken } from '@/lib/unsubscribeToken';
import { emailFromLink } from '@/lib/validation';

export const metadata: Metadata = { title: 'Unsubscribe | MAZAL', robots: { index: false, follow: false } };

type Params = { e?: string | string[]; t?: string | string[] };

/** Where the unsubscribe link in an email lands. Only the button stops the emails, never opening the page. */
export default async function Unsubscribe({ searchParams }: { searchParams: Promise<Params> }) {
  const { e, t } = await searchParams;
  const email = emailFromLink(e);
  if (!email || typeof t !== 'string' || !verifyEmailToken(email, t)) redirect('/unsubscribed?error=1');
  return (
    <main className="page plain">
      <div className="aurora" aria-hidden="true" style={{ position: 'absolute' }} />
      <header className="top">
        <span role="img" aria-label="MAZAL">
          <Mark className="top-mark lockup-mark" />
        </span>
      </header>
      {/* No splash screen here, so the text does not wait for one. */}
      <section className="hero" style={{ animation: 'none' }}>
        <h1 className="headline small">stop these emails?</h1>
        <p className="sub say">we take you off the list, so our emails to you end here.</p>
        {/* The button takes its place in the page by itself, as if the form around it were not there. */}
        <form style={{ display: 'contents' }} action={`/api/unsubscribe?${new URLSearchParams({ page: '1', e: email, t })}`} method="post">
          <button className="pill-btn btn act" type="submit">stop the emails</button>
        </form>
      </section>
    </main>
  );
}
