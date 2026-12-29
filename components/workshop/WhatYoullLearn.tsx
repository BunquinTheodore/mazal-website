import Reveal from '@/components/Reveal';

const PARTS = [
  'Introduction',
  'Cryptocurrency Foundation',
  'Crypto Trading Basics',
  'TradingView',
  'Risk Management and Psychology',
  'Candlestick Fundamentals',
  'Market Structure',
];

export default function WhatYoullLearn() {
  return (
    <section id="learn">
      <Reveal as="div" className="wrap center rv">
        <p className="eyebrow">What you&rsquo;ll learn</p>
        <h2>Built for People Who&rsquo;ve Never Traded</h2>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <ol className="wprog">
          {PARTS.map((part) => (
            <li key={part}>{part}</li>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}
