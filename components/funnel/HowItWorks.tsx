import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import './funnel.css';

const STEPS = [
  {
    title: 'Take the Money Check',
    body: 'Fifteen questions, about three minutes. You get your own numbers and one first step.',
  },
  {
    title: 'Join the free Discord',
    body: 'Say hello, pick your channels and start the 8 part Beginner Trading Workshop.',
  },
  {
    title: 'Go further when ready',
    body: 'Open a BingX account with code JOINMAZAL and fund it to unlock analyst setups, live sessions and mentorship.',
  },
] as const;

export default function HowItWorks() {
  return (
    <section id="how">
      <Reveal as="div" className="wrap center rv">
        <span className="eyebrow">How it works</span>
        <h2 className="fn-heading">
          <Words>
            Three steps, <span className="g">no pressure</span>
          </Words>
        </h2>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <ol className="fn-steps">
          {STEPS.map((step, i) => (
            <li className="fn-step" key={step.title}>
              <span className="fn-step-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}
