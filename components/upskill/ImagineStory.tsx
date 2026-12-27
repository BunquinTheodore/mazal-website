import Reveal from '@/components/Reveal';

const IMAGINE = [
  {
    title: 'Learn at Your Own Pace',
    body: 'Imagine learning on your own schedule. Easy to start. Hawak mo ang oras mo.',
  },
  {
    title: 'Both Sides of the Market',
    body: 'Imagine understanding how the market can move in both directions, and how to manage the risk.',
  },
  {
    title: 'Five Years From Now',
    body: 'Imagine the skills you could build five years from now, one lesson at a time.',
  },
];

export default function ImagineStory() {
  return (
    <section className="up-section">
      <div className="wrap">
        <Reveal as="div" className="rv center">
          <p className="eyebrow">Now take a moment to</p>
          <h2>
            Imagine These
          </h2>
        </Reveal>

        <div className="up-imagine">
          {IMAGINE.map((it) => (
            <Reveal as="div" className="rv" key={it.title}>
              <h3>{it.title}</h3>
              <p>{it.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
