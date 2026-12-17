import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import SectionCta from '@/components/funnel/SectionCta';
import { checkHref, DISCORD_URL } from '@/components/funnel/links';
import MetalLink from '@/components/metal/MetalLink';
import InView from './InView';
import './home.css';
import './home-sections.css';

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

const Check = () => (
  <svg className="hz-check" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M3 8.5l3 3 7-7" />
  </svg>
);

/**
 * The offer, in four different shapes: a wide headline with the three steps
 * as a horizontal track, free versus funded as two plan cards, the funded
 * levels as stepped cards, and what waiting costs as ruled columns.
 */
export default function Join() {
  return (
    <section id="offer" className="hx-dark hx-join">
      <div className="wrap">
        <Reveal as="div" id="how" className="rv hz-offer">
          <div className="hx-intro hz-offer-head">
            <div>
              <p className="hx-label">The offer</p>
              <h2 className="hx-h2 hz-offer-title">
                <Words>
                  Start for <span className="g">₱0</span>
                </Words>
              </h2>
            </div>
            <p className="hx-lede">
              Joining, the 8 part Beginner Trading Workshop, lessons and events are free. Go further with a funded
              account when you are ready. 1:1 mentorship has limited spots.
            </p>
          </div>
          <InView className="hz-track-wrap">
            <ol className="hz-track">
              {STEPS.map((step, i) => (
                <li key={step.title} style={{ ['--i' as string]: i }}>
                  <span className="hz-track-dot" aria-hidden="true">{i + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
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

        <Reveal as="div" id="access" className="rv hz-block">
          <p className="hx-label">Everything included</p>
          <h3 className="hx-h3">
            <Words>
              Learning is free. <span className="g">Setups need a funded account.</span>
            </Words>
          </h3>
          <div className="hz-plans">
            <div className="hz-plan">
              <p className="hz-plan-tag">Free</p>
              <p className="hz-plan-price">₱0</p>
              <p className="hz-plan-note">Join today, nothing to deposit</p>
              <ul>
                {FREE.map((item) => (
                  <li key={item}>
                    <Check />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="hz-plan hz-plan-funded">
              <p className="hz-plan-tag">With a funded account</p>
              <p className="hz-plan-price">From $50</p>
              <p className="hz-plan-note">Stays in your own BingX account</p>
              <ul>
                <li className="hz-plan-plus">Everything in Free, plus:</li>
                {FUNDED.map((item) => (
                  <li key={item}>
                    <Check />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>

        <Reveal as="div" className="rv hz-block">
          <p className="hx-label">Funded levels</p>
          <ol className="hz-tiers hx-stagger" aria-label="Funded account levels">
            {TIERS.map((tier, i) => (
              <li key={tier.name} className="hz-tier" style={{ ['--i' as string]: i }}>
                <span className="hz-tier-step" aria-hidden="true">Level {i + 1}</span>
                <h4>{tier.name}</h4>
                <p className="hz-tier-dep">
                  <span className="sr-only">Net deposit: </span>
                  {tier.deposit}
                </p>
                <p>{tier.gets}</p>
              </li>
            ))}
          </ol>
          <p className="hx-fine">
            Funded access needs a BingX account opened with the MAZAL referral code JOINMAZAL, and a deposit of at
            least $50 that stays in your own account. Your level follows your net deposit, which BingX checks every
            day. MAZAL earns a share of the trading fees from members who join that way. Setups depend on analyst
            availability and the market, trading carries risk, and any setup can lose.
          </p>
        </Reveal>

        <Reveal as="div" id="return" className="rv hz-block">
          <p className="hx-label">The return</p>
          <h3 className="hx-h3">
            <Words>
              What waiting <span className="g">costs you</span>
            </Words>
          </h3>
          <ul className="hx-cols hz-return hx-stagger">
            {RETURNS.map((item, i) => (
              <li key={item.title} style={{ ['--i' as string]: i }}>
                <span className="hz-return-word">{item.title}</span>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
          <SectionCta label="Start with three minutes" src="home-return" />
        </Reveal>
      </div>
    </section>
  );
}
