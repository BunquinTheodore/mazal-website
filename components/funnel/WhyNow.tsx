import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import './funnel.css';

export default function WhyNow() {
  return (
    <section id="why">
      <Reveal as="div" className="wrap center rv">
        <span className="eyebrow">Why now</span>
        <h2 className="fn-heading">
          <Words>
            Crypto never closes. <span className="g fn-line">Your plan should be ready first.</span>
          </Words>
        </h2>
        <p className="sub fn-wide">
          Crypto trades around the clock and gold moves every weekday. Most people start with a tip, a signal or a
          friend&rsquo;s screenshot. What decides whether they stay is whether they had a plan before the first trade.
        </p>
      </Reveal>
    </section>
  );
}
