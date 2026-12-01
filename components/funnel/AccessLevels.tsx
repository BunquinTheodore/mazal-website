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
        <p className="fn-note">
          Funded access needs an exchange account opened through the MAZAL referral link, with a deposit of at
          least $50 that stays in your own account. MAZAL earns a share of the trading fees from members who join
          that way. Trading carries risk, and any setup can lose.
        </p>
      </Reveal>
    </section>
  );
}
