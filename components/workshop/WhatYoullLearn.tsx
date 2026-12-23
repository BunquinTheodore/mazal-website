import Reveal from '@/components/Reveal';

export default function WhatYoullLearn() {
  return (
    <section id="learn">
      <Reveal as="div" className="wrap center rv">
        <p className="eyebrow">What you&rsquo;ll learn</p>
        <h2>Built for people who&rsquo;ve never traded</h2>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <div className="wtodo">
          <p className="todo-badge">TODO: course program from Julia</p>
          <ul>
            <li>What crypto actually is, in plain language</li>
            <li>How to safely set up and use an exchange account</li>
            <li>Reading a chart for the first time</li>
            <li>The basics of risk management (protecting your capital)</li>
            <li>Placeholder topic, final program pending</li>
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
