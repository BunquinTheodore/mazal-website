import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import SectionCta from '@/components/funnel/SectionCta';
import InView from './InView';
import './home.css';
import './home-sections.css';

const POINTS = [
  {
    title: 'The signal',
    body: 'A signal tells you what to click. It does not tell you why the trade makes sense.',
  },
  {
    title: 'The gap',
    body: 'Without your own rules you cannot say how much to risk, where you are wrong, or what to do when it turns.',
  },
  {
    title: 'The cost',
    body: 'You copy trades you cannot explain, size them by feeling, and cannot tell a good call from a lucky one. Waiting to fix that shows up in your account.',
  },
] as const;

const ROWS = [
  ['Copying signals you cannot explain', 'Trades you can explain: entry, invalidation and reasoning'],
  ['Sizing by feeling', 'Risk rules written before you click'],
  ['Learning alone', 'A community that answers back'],
  ['Unsure what your money should do next', 'One clear first step from your own Money Check numbers'],
] as const;

/**
 * Why now, the problem and the change, each with its own shape: a wide
 * statement with a signal line running the full width, the problem as three
 * numbered cards, and the change as before-to-after rows.
 */
export default function Shift() {
  return (
    <section id="why" className="hx-ink">
      <div className="wrap">
        <Reveal as="div" className="rv hz-why">
          <div>
            <p className="hx-label">Why now</p>
            <h2 className="hx-h2 hz-why-title">
              <Words>
                Crypto never closes. <span className="g">Your plan should be ready first.</span>
              </Words>
            </h2>
          </div>
          <p className="hx-lede">
            Crypto trades around the clock and gold moves every weekday. Most people start with a tip, a signal or a
            friend&rsquo;s screenshot. What decides whether they stay is whether they had a plan before the first trade.
          </p>
          <InView className="hx-calm hz-calm">
            <svg viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path
                className="hx-calm-noise"
                pathLength={1}
                d="M0 70 L40 30 L70 96 L110 24 L140 100 L180 40 L210 88 L250 18 L285 98 L320 46 L350 80 L390 34 L420 86 L460 60"
              />
              <path className="hx-calm-line" pathLength={1} d="M460 60 L1200 60" />
              <circle className="hx-calm-node" cx="460" cy="60" r="5" />
            </svg>
            <span className="hz-calm-tags" aria-hidden="true">
              <span>Following tips</span>
              <span>Following a plan</span>
            </span>
          </InView>
        </Reveal>

        <Reveal as="div" id="problem" className="rv hz-problem">
          <div className="hz-problem-head">
            <p className="hx-label">The problem</p>
            <h3 className="hx-h3">
              <Words>
                Following signals <span className="g">is not a system</span>
              </Words>
            </h3>
          </div>
          <ol className="hz-cards hx-stagger">
            {POINTS.map((point, i) => (
              <li key={point.title} className="hz-card" style={{ ['--i' as string]: i }}>
                <span className="hz-card-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <h4>{point.title}</h4>
                <p>{point.body}</p>
              </li>
            ))}
          </ol>
          <blockquote className="hz-pull">
            You want steady results, but you follow whatever is posted today. What is missing is a system, not another
            signal.
          </blockquote>
          <SectionCta label="Find out which one you are" src="home-problem" />
        </Reveal>

        <Reveal as="div" id="transformation" className="rv hz-change">
          <div className="hz-change-head">
            <p className="hx-label">The change</p>
            <h3 className="hx-h3">
              <Words>
                From following <span className="g">to deciding</span>
              </Words>
            </h3>
            <p className="hx-fine">This is the direction we help you build, not a promise of results. Trading carries risk.</p>
            <SectionCta label="See your own first step" src="home-change" />
          </div>
          <ul className="hz-shifts hx-stagger" aria-label="Before and with a system">
            {ROWS.map(([before, after], i) => (
              <li key={before} style={{ ['--i' as string]: i }}>
                <span className="hz-before">
                  <span className="sr-only">Before: </span>
                  {before}
                </span>
                <svg className="hz-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
                <span className="hz-after">
                  <span className="sr-only">With a system: </span>
                  {after}
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
