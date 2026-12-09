import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import { checkHref, DISCORD_URL } from './links';
import './funnel.css';

type Tier = { name: string; deposit: string; gets: string };

/** Levels follow net deposit (deposits minus withdrawals), checked daily. */
const TIERS: readonly Tier[] = [
  { name: 'BingX Verified', deposit: '$50 to $499', gets: 'Analyst setups and group mentorship.' },
  {
    name: 'BingX+',
    deposit: '$500 to $1,999',
    gets: 'Everything above, plus focused 1:1 mentorship with our analysts, more crypto signals and more perks.',
  },
  { name: 'BingX+ VIP', deposit: '$2,000 and up', gets: 'Everything above, plus higher fee rebates.' },
];

export default function Offer() {
  return (
    <section id="offer">
      <Reveal as="div" className="wrap center rv">
        <span className="eyebrow">The offer</span>
        <h2 className="fn-heading">
          <Words>
            Start for <span className="g">₱0</span>
          </Words>
        </h2>
        <p className="sub fn-wide">
          Joining, the 8 part Beginner Trading Workshop, lessons and events are free. Go further with a funded
          account when you are ready. 1:1 mentorship has limited spots.
        </p>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <div className="fn-tiers">
          {TIERS.map((tier) => (
            <div className="card fn-card fn-tier" key={tier.name}>
              <h3>{tier.name}</h3>
              <p className="fn-tier-deposit">{tier.deposit} net deposit</p>
              <p>{tier.gets}</p>
            </div>
          ))}
        </div>
        <p className="fn-note">
          Funded access needs a BingX account opened with the MAZAL referral code JOINMAZAL, and a deposit of at
          least $50 that stays in your own account. Your level follows your net deposit, which BingX checks every
          day. MAZAL earns a share of the trading fees from members who join that way. Setups depend on analyst
          availability and the market, trading carries risk, and any setup can lose.
        </p>
        <div className="herobtns fn-btnrow">
          <a className="btn" href={checkHref('home-offer')}>Take the Money Check</a>
          <a className="btn dark" href={DISCORD_URL} target="_blank" rel="noopener noreferrer">Join the free Discord</a>
        </div>
      </Reveal>
    </section>
  );
}
