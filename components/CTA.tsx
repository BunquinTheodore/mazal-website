import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import { checkHref, DISCORD_URL } from '@/components/funnel/links';
import MetalLink from '@/components/metal/MetalLink';

export default function CTA() {
  return (
    <section className="cv-cta">
      <Reveal as="div" className="wrap rv">
        <div className="cta">
          <p className="hx-label">Start today</p>
          <h2><Words>Good fortune favors<br /><span className="g">the prepared</span></Words></h2>
          <p className="sub" style={{ margin: '14px auto 0' }}>1:1 mentorship spots are limited and the community meets every week. Start with your own numbers, then join us.</p>
          <div className="ctafree">
            <span>Joining, lessons, workshops and events are free. Analyst setups and mentorship need a funded account.</span>
          </div>
          <div className="ctabtns">
            <MetalLink href={checkHref('home-cta')}>Take the Money Check</MetalLink>
            <a className="btn ghost" href={DISCORD_URL} target="_blank" rel="noopener">Join the Discord</a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
