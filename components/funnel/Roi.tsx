import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import './funnel.css';
import SectionCta from './SectionCta';

const RETURNS = [
  {
    title: 'Time',
    body: 'Three minutes for the Money Check. An 8 part workshop that starts from zero.',
  },
  {
    title: 'Money',
    body: 'Information is free everywhere. Your time and your capital are not. Learning alone with real money on the line is the expensive way.',
  },
  {
    title: 'Opportunity',
    body: 'Sessions and events run every week. Each week you wait is a week of them you did not use.',
  },
] as const;

export default function Roi() {
  return (
    <section id="return">
      <Reveal as="div" className="wrap center rv">
        <span className="eyebrow">The return</span>
        <h2 className="fn-heading">
          <Words>
            What waiting <span className="g">costs you</span>
          </Words>
        </h2>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <div className="fn-rules">
          {RETURNS.map((item) => (
            <div className="fn-rule" key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </div>
          ))}
        </div>
        <SectionCta label="Start with three minutes" src="home-return" />
      </Reveal>
    </section>
  );
}
