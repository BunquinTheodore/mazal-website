import type { Metadata } from 'next';
import GlassPage from '@/components/GlassPage';

export const metadata: Metadata = { title: 'Page Not Found | MAZAL' };

/** What someone sees at an address that does not exist, with the way back. The homepage is a static page, so the link loads it in full. */
export default function NotFound() {
  return (
    <GlassPage>
      <h1>this page isn’t here.</h1>
      <p className="dj-lead">the link may be old, or the address has a typo.</p>
      <a className="btn" href="/">go to the homepage</a>
    </GlassPage>
  );
}
