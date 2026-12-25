import type { Metadata } from 'next';
import GlassPage from '@/components/GlassPage';
import { INVITE_URL } from '@/lib/discordJoin';
import { TOPICS } from '@/lib/lessons';
import './lessons.css';

// Part of the free kit: people get the link by email, so search engines are asked to leave it out.
export const metadata: Metadata = {
  title: 'Free Trading Lessons | MAZAL',
  description: '14 short trading lessons from Mazal, free to read.',
  robots: { index: false, follow: false },
};

const list = (
  <div className="ls">
    {TOPICS.map((topic) => (
      <section key={topic.name}>
        <h2>{topic.name}</h2>
        <ul>
          {topic.lessons.map((lesson) => (
            <li key={lesson.file}>
              <a href={`/lessons/${lesson.file}.pdf`}>
                <b>{lesson.title}</b>
                <span>{lesson.hook.replaceAll("'", '’')}</span>
                <i aria-hidden="true">open</i>
              </a>
            </li>
          ))}
        </ul>
      </section>
    ))}
    <div className="ls-end">
      <p className="dj-lead">want to see this applied on live charts? that’s what the mazal discord is for.</p>
      <a className="btn" href={INVITE_URL}>join the discord</a>
      <p className="dj-note">education only, not financial advice. futures trading with leverage can lose money fast, including the money you put up.</p>
    </div>
  </div>
);

export default function LessonsPage() {
  return (
    <GlassPage below={list}>
      <h1>14 free trading lessons.</h1>
      <p className="dj-lead">each one takes about three minutes and stands on its own, so start with whatever’s costing you most right now.</p>
    </GlassPage>
  );
}
