import type { Metadata } from 'next';
import GlassPage from '@/components/GlassPage';
import Reveal from '@/components/Reveal';
import { INVITE_URL } from '@/lib/discordJoin';
import '../lessons/lessons.css';

// The link goes out in the kit email, so search engines are asked to leave it out.
export const metadata: Metadata = {
  title: 'Your Free Kit | MAZAL',
  description: 'The indicator, trading guides, trading journal and money tracker from Mazal.',
  robots: { index: false, follow: false },
};

const ITEMS = [
  { href: '/kit/mazal-advanced-sequential.pine', title: 'advanced sequential trading indicator', hint: 'the code for tradingview.', action: 'download', file: true },
  { href: '/lessons', title: 'trading guides', hint: '14 short lessons on plans, risk and more.', action: 'open', file: false },
  { href: '/kit/mazal-trading-journal.xlsx', title: 'trading journal', hint: 'log your entry, stop, target, result and reason.', action: 'download', file: true },
  { href: '/kit/mazal-money-tracker.xlsx', title: 'money tracker', hint: 'see where your money goes each month.', action: 'download', file: true },
];

const items = (
  <div className="ls">
    <Reveal as="section" className="rv">
      <h2>your kit</h2>
      <ul>
        {ITEMS.map((item) => (
          <li key={item.href}>
            <a href={item.href} download={item.file || undefined}>
              <b>{item.title}</b>
              <span>{item.hint}</span>
              <i aria-hidden="true">{item.action}</i>
            </a>
          </li>
        ))}
      </ul>
    </Reveal>
    <Reveal as="section" className="rv">
      <h2>using the indicator</h2>
      <p className="dj-note">open the file and copy everything. in tradingview, open the pine editor, paste it, then press add to chart.</p>
      <p className="dj-note">it counts a setup from 1 to 9, then a countdown from 1 to 13. signals come after a 9 or a 13 once price turns, and are only confirmed when the candle closes. it draws the entry, target and stop.</p>
    </Reveal>
    <Reveal className="rv ls-end">
      <p className="dj-lead">want the signals too? start in our discord.</p>
      <a className="btn" href={INVITE_URL}>join the discord</a>
      <p className="dj-note">trading involves risk. any signal can lose. only trade what you can afford to lose. not financial advice.</p>
    </Reveal>
  </div>
);

export default function KitPage() {
  return (
    <GlassPage below={items}>
      <h1>your free kit.</h1>
      <p className="dj-lead">the indicator, the guides, a trading journal and a money tracker.</p>
    </GlassPage>
  );
}
