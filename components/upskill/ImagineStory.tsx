import Reveal from '@/components/Reveal';
import Words from '@/components/Words';

const IMAGINE = [
  {
    title: 'Learn at your own pace',
    body: 'Imagine learning on your own schedule. Easy to start. Hawak mo ang oras mo.',
  },
  {
    title: 'Both sides of the market',
    body: 'Imagine understanding how the market can move in both directions, and how to manage the risk.',
  },
  {
    title: 'Five years from now',
    body: 'Imagine the skills you could build five years from now, one lesson at a time.',
  },
];

export default function ImagineStory() {
  return (
    <section className="up-section">
      <div className="wrap">
        <Reveal as="div" className="rv center">
          <span className="up-kicker">Now take a moment to</span>
          <h2>
            <Words>
              <span className="g">Imagine</span> these
            </Words>
          </h2>
        </Reveal>

        <div className="up-imagine">
          {IMAGINE.map((it) => (
            <Reveal as="div" className="rv card up-imagine-card" key={it.title}>
              <h3>{it.title}</h3>
              <p>{it.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
