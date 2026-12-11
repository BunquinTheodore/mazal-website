import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import SectionCta from '@/components/funnel/SectionCta';
import InView from './InView';
import './home.css';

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

/** Why now, the problem and the change, told as one light chapter: a sticky statement beside the argument. */
export default function Shift() {
  return (
    <section id="why" className="hx-ink">
      <div className="wrap hx-split">
        <div className="hx-aside">
          <Reveal as="div" className="rv hx-sticky">
            <p className="hx-label">Why now</p>
            <h2 className="hx-h2">
              <Words>
                Crypto never closes. <span className="g">Your plan should be ready first.</span>
              </Words>
            </h2>
            <p className="hx-lede">
              Crypto trades around the clock and gold moves every weekday. Most people start with a tip, a signal or a
              friend&rsquo;s screenshot. What decides whether they stay is whether they had a plan before the first trade.
            </p>
            <InView className="hx-calm">
              <svg viewBox="0 0 400 120" aria-hidden="true" focusable="false">
                <path
                  className="hx-calm-noise"
                  pathLength={1}
                  d="M0 70 L18 40 L32 88 L50 30 L64 96 L80 46 L94 80 L110 24 L124 92 L140 52 L154 74 L170 36 L186 84 L200 60"
                />
                <path className="hx-calm-line" pathLength={1} d="M200 60 L400 60" />
                <circle className="hx-calm-node" cx="200" cy="60" r="4" />
              </svg>
            </InView>
          </Reveal>
        </div>

        <div className="hx-main">
          <Reveal as="div" id="problem" className="rv hx-block">
            <p className="hx-label">The problem</p>
            <h3 className="hx-h3">
              <Words>
                Following signals <span className="g">is not a system</span>
              </Words>
            </h3>
            <ol className="hx-index hx-stagger">
              {POINTS.map((point, i) => (
                <li key={point.title} style={{ ['--i' as string]: i }}>
                  <span className="hx-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h4>{point.title}</h4>
                    <p>{point.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="hx-quote">
              You want steady results, but you follow whatever is posted today. What is missing is a system, not another
              signal.
            </p>
            <SectionCta label="Find out which one you are" src="home-problem" />
          </Reveal>

          <Reveal as="div" id="transformation" className="rv hx-block">
            <p className="hx-label">The change</p>
            <h3 className="hx-h3">
              <Words>
                From following <span className="g">to deciding</span>
              </Words>
            </h3>
            <div className="hx-table hx-stagger" role="table" aria-label="Before and after">
              <div className="hx-tr hx-th" role="row">
                <span role="columnheader">Before</span>
                <span role="columnheader">With a system</span>
              </div>
              {ROWS.map(([before, after], i) => (
                <div className="hx-tr" role="row" key={before} style={{ ['--i' as string]: i + 1 }}>
                  <p role="cell">{before}</p>
                  <p role="cell">{after}</p>
                </div>
              ))}
            </div>
            <p className="hx-fine">This is the direction we help you build, not a promise of results. Trading carries risk.</p>
            <SectionCta label="See your own first step" src="home-change" />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
