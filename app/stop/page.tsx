import type { Metadata } from 'next';
import GlassPage from '@/components/GlassPage';
import { isListId } from '@/lib/mailingList';

export const metadata: Metadata = {
  title: 'Stop the emails | MAZAL',
  description: 'Take your address off the Mazal mailing list.',
  robots: { index: false },
};

type Search = { c?: string | string[]; done?: string; failed?: string };

export default async function StopPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { c, done, failed } = await searchParams;
  if (done) {
    return (
      <GlassPage>
        <h1>You&apos;re Off the List</h1>
        <p className="dj-lead">we won&apos;t send you any more kit or lesson emails.</p>
      </GlassPage>
    );
  }
  if (!isListId(c)) {
    return (
      <GlassPage>
        <h1>This Link Is Incomplete</h1>
        <p className="dj-lead">reply &quot;stop&quot; to any of our emails and we take you off the list.</p>
      </GlassPage>
    );
  }
  return (
    <GlassPage>
      <h1>{failed ? "That Didn't Work" : 'Stop These Emails?'}</h1>
      <p className="dj-lead">{failed ? 'try once more, or reply "stop" to any of our emails.' : 'we take you off the list, so the kit and lesson emails end here.'}</p>
      <form action={`/api/stop?page=1&c=${c}`} method="post">
        <button className="btn" type="submit">{failed ? 'try again' : 'stop the emails'}</button>
      </form>
    </GlassPage>
  );
}
