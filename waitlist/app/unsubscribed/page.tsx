import Glass from '@/components/Glass';
import Lockup from '@/components/Lockup';

export const metadata = { title: 'Unsubscribed | MAZAL', robots: { index: false, follow: false } };

export default async function Unsubscribed({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const failed = Boolean((await searchParams).error);
  return (
    <main className="page plain">
      <Lockup />
      <section className="hero">
        <h1 className="headline small">{failed ? 'that link did not work.' : 'you\u2019re unsubscribed.'}</h1>
        <div className="say">
          <p className="sub">
            {failed
              ? 'the link may be incomplete. reply to any email from us and we will remove you by hand.'
              : 'we will not email you again. if that was a mistake, you can always sign up again.'}
          </p>
        </div>
        <a className="btn act" href="/">back to mazal</a>
      </section>
      <Glass name="mark" />
    </main>
  );
}
