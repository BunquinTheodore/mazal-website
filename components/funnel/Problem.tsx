import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import './funnel.css';
import SectionCta from './SectionCta';

const POINTS = [
  {
    title: 'The signal',
    body: 'A signal tells you what to click. It does not tell you why the trade makes sense.',
  },
  {
    title: 'The gap',
    body: 'Without your own rules you cannot say how much to risk, where you are wrong, or what to do when it turns.',
  },
  {
    title: 'The cost',
    body: 'You copy trades you cannot explain, size them by feeling, and cannot tell a good call from a lucky one. Waiting to fix that shows up in your account.',
  },
] as const;

export default function Problem() {
  return (
    <section id="problem">
      <Reveal as="div" className="wrap center rv">
        <span className="eyebrow">The problem</span>
        <h2 className="fn-heading">
          <Words>
            Following signals <span className="g">is not a system</span>
          </Words>
        </h2>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <div className="fn-rules">
          {POINTS.map((point) => (
            <div className="fn-rule" key={point.title}>
              <h3>{point.title}</h3>
              <p>{point.body}</p>
            </div>
          ))}
        </div>
        <p className="fn-small fn-reality">
          You want steady results, but you follow whatever is posted today. What is missing is a system, not another signal.
        </p>
        <SectionCta label="Find out which one you are" src="home-problem" />
      </Reveal>
    </section>
  );
}
