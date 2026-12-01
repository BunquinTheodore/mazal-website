import Reveal from '@/components/Reveal';
import Words from '@/components/Words';

const IMAGINE = [
  {
    title: 'You are your own boss',
    body: 'Imagine relying on yourself and making money anytime. Easy to start. Hawak mo ang oras mo.',
  },
  {
    title: 'Both sides of the market',
    body: 'Imagine how powerful you become knowing you can trade both sides of the market.',
  },
  {
    title: 'Five years from now',
    body: 'Imagine your life five years from now, when your income today is barya nalang.',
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
