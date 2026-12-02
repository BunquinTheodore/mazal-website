import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import './funnel.css';

type Level = {
  title: string;
  items: readonly string[];
  funded?: boolean;
};

const LEVELS: readonly Level[] = [
  {
    title: 'Free',
    items: [
      'Market insights',
      'Beginner workshop and learning library',
      'Community discussions',
      'Events and coffee meetups',
    ],
  },
  {
    title: 'With a funded account',
    items: [
      'Analyst setups with the reward to risk written on each',
      'Live trading sessions and take home activities',
      'Mentorship from our analysts',
    ],
    funded: true,
  },
];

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

export default function AccessLevels() {
  return (
    <section id="access">
      <Reveal as="div" className="wrap center rv">
        <span className="eyebrow">How access works</span>
        <h2 className="fn-heading">
          <Words>
            Learning is free. <span className="g">Setups need a funded account.</span>
          </Words>
        </h2>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <div className="fn-levels">
          {LEVELS.map((level) => (
            <div className={`card fn-card fn-level${level.funded ? ' fn-level-funded' : ''}`} key={level.title}>
              <h3>{level.title}</h3>
              <ul>
                {level.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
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
          day. 1:1 mentorship has limited spots. MAZAL earns a share of the trading fees from members who join that
          way. Setups depend on analyst availability and the market, trading carries risk, and any setup can lose.
        </p>
      </Reveal>
    </section>
  );
}
