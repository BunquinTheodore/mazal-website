import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import SectionCta from '@/components/funnel/SectionCta';
import { checkHref, DISCORD_URL } from '@/components/funnel/links';
import MetalLink from '@/components/metal/MetalLink';
import InView from './InView';
import './home.css';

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

const FREE = [
  'Market insights',
  'Beginner workshop and learning library',
  'Community discussions',
  'Events and coffee meetups',
] as const;

const FUNDED = [
  'Analyst setups with the reward to risk written on each',
  'Live trading sessions and take home activities',
  'Mentorship from our analysts',
] as const;

/** Levels follow net deposit (deposits minus withdrawals), checked daily. */
const TIERS = [
  { name: 'BingX Verified', deposit: '$50 to $499', gets: 'Analyst setups and group mentorship.' },
  {
    name: 'BingX+',
    deposit: '$500 to $1,999',
    gets: 'Everything above, plus focused 1:1 mentorship with our analysts, more crypto signals and more perks.',
  },
  { name: 'BingX+ VIP', deposit: '$2,000 and up', gets: 'Everything above, plus higher fee rebates.' },
] as const;

const RETURNS = [
  { title: 'Time', body: 'Three minutes for the Money Check. An 8 part workshop that starts from zero.' },
  {
    title: 'Money',
    body: 'Information is free everywhere. Your time and your capital are not. Learning alone with real money on the line is the expensive way.',
  },
  {
    title: 'Opportunity',
    body: 'Sessions and events run every week. Each week you wait is a week of them you did not use.',
  },
] as const;

/** The offer, what each level includes, how to start and what waiting costs, as one sticky split chapter. */
export default function Join() {
  return (
    <section id="offer" className="hx-dark hx-join">
      <div className="wrap hx-split">
        <div className="hx-aside">
          <Reveal as="div" className="rv hx-sticky">
            <p className="hx-label">The offer</p>
            <h2 className="hx-h2 hx-h2-xl">
              <Words>
                Start for <span className="g">₱0</span>
              </Words>
            </h2>
            <p className="hx-lede">
              Joining, the 8 part Beginner Trading Workshop, lessons and events are free. Go further with a funded
              account when you are ready. 1:1 mentorship has limited spots.
            </p>
            <InView className="hx-steps-wrap">
              <ol id="how" className="hx-steps">
                {STEPS.map((step, i) => (
                  <li key={step.title} style={{ ['--i' as string]: i }}>
                    <span className="hx-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </InView>
            <div className="hx-btns">
              <MetalLink href={checkHref('home-offer')}>Take the Money Check</MetalLink>
              <a className="fn-link" href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
                Join the free Discord
              </a>
            </div>
          </Reveal>
        </div>

        <div className="hx-main">
          <Reveal as="div" id="access" className="rv hx-block">
            <p className="hx-label">Everything included</p>
            <h3 className="hx-h3">
              <Words>
                Learning is free. <span className="g">Setups need a funded account.</span>
              </Words>
            </h3>
            <div className="hx-compare">
              <div>
                <h4>Free</h4>
                <ul>
                  {FREE.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="hx-compare-funded">
                <h4>With a funded account</h4>
                <ul>
                  {FUNDED.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>

          <Reveal as="div" className="rv hx-block">
            <p className="hx-label">Funded levels</p>
            <div className="hx-table hx-tiers hx-stagger" role="table" aria-label="Funded account levels">
              <div className="hx-tr hx-th" role="row">
                <span role="columnheader">Level</span>
                <span role="columnheader">Net deposit</span>
                <span role="columnheader">What you get</span>
              </div>
              {TIERS.map((tier, i) => (
                <div className="hx-tr" role="row" key={tier.name} style={{ ['--i' as string]: i + 1 }}>
                  <p role="cell" className="hx-tier-name">{tier.name}</p>
                  <p role="cell" className="hx-tier-dep">{tier.deposit}</p>
                  <p role="cell">{tier.gets}</p>
                </div>
              ))}
            </div>
            <p className="hx-fine">
              Funded access needs a BingX account opened with the MAZAL referral code JOINMAZAL, and a deposit of at
              least $50 that stays in your own account. Your level follows your net deposit, which BingX checks every
              day. MAZAL earns a share of the trading fees from members who join that way. Setups depend on analyst
              availability and the market, trading carries risk, and any setup can lose.
            </p>
          </Reveal>

          <Reveal as="div" id="return" className="rv hx-block">
            <p className="hx-label">The return</p>
            <h3 className="hx-h3">
              <Words>
                What waiting <span className="g">costs you</span>
              </Words>
            </h3>
            <ol className="hx-index hx-stagger">
              {RETURNS.map((item, i) => (
                <li key={item.title} style={{ ['--i' as string]: i }}>
                  <span className="hx-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h4>{item.title}</h4>
                    <p>{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <SectionCta label="Start with three minutes" src="home-return" />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
