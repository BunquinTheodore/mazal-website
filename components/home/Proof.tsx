import Image from 'next/image';
import Reveal from '@/components/Reveal';
import AutoVideo from '@/components/AutoVideo';
import Words from '@/components/Words';
import Counter from '@/components/Counter';
import InView from './InView';
import './home.css';

const TESTIMONIALS = [
  {
    initials: 'MI',
    name: 'Miazei',
    role: 'Beginner trader',
    quote: (
      <>
        <b>Mazal has been like a flashlight in the dark</b>, guiding me through the uncertainties of trading. I am deeply
        grateful to the community for their genuine willingness to uplift others.
      </>
    ),
  },
  {
    initials: 'AJ',
    name: 'Ajax',
    role: 'MZL member',
    quote: (
      <>
        It&rsquo;s not just about the profit; it&rsquo;s about the environment they&rsquo;ve built, a space fueled by
        motivation, a sharp business driven mindset, and a shared hunger for success.
      </>
    ),
  },
  {
    initials: 'KE',
    name: 'Ketsu',
    role: 'MZL member',
    quote: (
      <>
        In Mazal I learned how to take profit. Because of the last trading event I also learned to{' '}
        <b>close position first before flexing</b>. You can&apos;t larp PnL cards that you didn&apos;t TP&apos;d forever.
      </>
    ),
  },
];

/** Numbers, event films, recaps and member words in one proof chapter. */
export default function Proof() {
  return (
    <section id="performance" className="hx-ink">
      <div className="wrap">
        <Reveal as="div" className="rv hx-intro">
          <div>
            <p className="hx-label">Performance and milestones</p>
            <h2 className="hx-h2">
              <Words>
                The community, <span className="g">in numbers</span>
              </Words>
            </h2>
          </div>
          <p className="hx-lede hx-intro-side">
            Trade recaps and trade breakdowns are shared openly in the Discord: what worked, what didn&apos;t, and why.
          </p>
        </Reveal>

        <Reveal as="dl" className="rv hx-stats hx-stagger">
          <div style={{ ['--i' as string]: 0 }}>
            <dt><Counter to={0} prefix="₱" /></dt>
            <dd>Fee to join the community</dd>
          </div>
          <div style={{ ['--i' as string]: 1 }}>
            <dt><Counter to={8} suffix=" Part" /></dt>
            <dd>Free beginner trading workshop</dd>
          </div>
          <div style={{ ['--i' as string]: 2 }}>
            <dt>Weekly</dt>
            <dd>Live sessions and community events</dd>
          </div>
        </Reveal>

        <Reveal as="div" id="highlights" className="rv hx-bento">
          <figure className="hx-tile hx-tile-a">
            <AutoVideo src="/videos/bull-vs-bear-web.mp4" poster="/videos/bull-vs-bear-poster.jpg" />
            <figcaption>Bull vs Bear</figcaption>
          </figure>
          <figure className="hx-tile hx-tile-b">
            <AutoVideo
              src="/videos/trading-battlegrounds-2026-web.mp4"
              poster="/videos/trading-battlegrounds-2026-poster.jpg"
            />
            <figcaption>Trading Battlegrounds 2026</figcaption>
          </figure>
          <figure className="hx-tile hx-tile-c">
            <AutoVideo src="/assets/images/asset-021.mp4" poster="/assets/images/asset-021-poster.jpg" />
            <figcaption>Trade recaps</figcaption>
          </figure>
          <figure className="hx-tile hx-tile-d">
            <Image
              src="/assets/images/asset-036.png"
              alt="MAZAL weekly trading schedule"
              width={940}
              height={788}
              sizes="(max-width: 900px) 90vw, 40vw"
            />
            <figcaption>Weekly schedule</figcaption>
          </figure>
        </Reveal>
      </div>

      <div id="testimonials" className="hx-voices">
        <div className="wrap hx-partners-head">
          <p className="hx-label">Straight from the community</p>
          <p className="hx-count">Unedited words from members, shared in our Discord.</p>
        </div>
        <InView className="hx-marquee hx-marquee-quotes">
          {[0, 1].map((copy) => (
            <ul className="hx-marquee-track" aria-hidden={copy === 1 || undefined} key={copy}>
              {[...TESTIMONIALS, ...TESTIMONIALS].map((t, i) => (
                <li
                  className={i < TESTIMONIALS.length ? 'hx-quote-card' : 'hx-quote-card hx-quote-repeat'}
                  aria-hidden={i >= TESTIMONIALS.length || undefined}
                  key={`${t.name}-${copy}-${i}`}
                >
                  <blockquote>{t.quote}</blockquote>
                  <p className="hx-who">
                    <span className="hx-avatar" aria-hidden="true">{t.initials}</span>
                    <span>
                      {t.name}
                      <small>{t.role}</small>
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          ))}
        </InView>
      </div>

      <div className="wrap">
        <p className="disc">
          Disclaimer: Results shared by the community are for education only and are not typical or guaranteed. Trading
          involves substantial risk of loss. Nothing in this community is financial advice, always do your own research
          and never trade money you can&apos;t afford to lose.
        </p>
      </div>
    </section>
  );
}
