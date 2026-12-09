import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import './funnel.css';
import SectionCta from './SectionCta';

const ROWS = [
  ['Copying signals you cannot explain', 'Trades you can explain: entry, invalidation and reasoning'],
  ['Sizing by feeling', 'Risk rules written before you click'],
  ['Learning alone', 'A community that answers back'],
  ['Unsure what your money should do next', 'One clear first step from your own Money Check numbers'],
] as const;

export default function Transformation() {
  return (
    <section id="transformation">
      <Reveal as="div" className="wrap center rv">
        <span className="eyebrow">The change</span>
        <h2 className="fn-heading">
          <Words>
            From following <span className="g">to deciding</span>
          </Words>
        </h2>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <div className="fn-shift" role="table" aria-label="Before and after">
          <div className="fn-shift-head" role="row">
            <span role="columnheader">Before</span>
            <span role="columnheader">With a system</span>
          </div>
          {ROWS.map(([before, after]) => (
            <div className="fn-shift-row" role="row" key={before}>
              <p role="cell">{before}</p>
              <p role="cell">{after}</p>
            </div>
          ))}
        </div>
        <p className="fn-small">This is the direction we help you build, not a promise of results. Trading carries risk.</p>
        <SectionCta label="See your own first step" src="home-change" />
      </Reveal>
    </section>
  );
}
