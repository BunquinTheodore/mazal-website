import type { Metadata } from 'next';
import Image from 'next/image';
import Footer from '@/components/Footer';
import type { Photo } from '@/components/PhotoShow';
import WorkshopHero from '@/components/workshop/WorkshopHero';
import Points from '@/components/workshop/Points';
import HowItWorks from '@/components/workshop/HowItWorks';
import SignupForm from '@/components/workshop/SignupForm';
import WorkshopFAQ from '@/components/workshop/WorkshopFAQ';
import StickyJoinBar from '@/components/workshop/StickyJoinBar';
import './jumpstart.css';

export const metadata: Metadata = {
  title: 'Free Beginner Trading Jumpstart | MAZAL',
  description:
    'Go from zero to your first trade, in one sitting. Join the free Mazal Beginner Trading Jumpstart, powered by GN Club.',
};

const DISCORD_URL = 'https://discord.com/invite/joinmazal';

// Photos of about 7:4, the shape of the stage. The 3:2 event photos have a logo strip over the picture.
const PHOTOS: Photo[] = [
  { src: '/assets/images/asset-086.jpg', alt: 'Two men at a table with a laptop, one speaking into a microphone, a third man standing behind them' },
  { src: '/assets/images/asset-077.jpg', alt: 'A man in the audience speaks into a microphone while the others listen' },
  { src: '/assets/images/asset-019.jpg', alt: 'Two men sit and talk over cold drinks' },
  { src: '/assets/images/asset-065.jpg', alt: 'Six people around a wooden table with a laptop' },
];

const FREE = ['Daily market analysis', '8-part workshop', 'Discord community', 'Events & meetups', 'Partner perks'];

const DESK = [
  'Elite trader access',
  'Trade setups & alerts*',
  'Jobs & referrals',
  'Live trading sessions',
  'Mentorship & 1-on-1 tips',
  'Priority support',
  'Early access',
  'Elite badge',
  'Merch giveaway',
];

const QUESTIONS = [
  {
    question: 'Is it really free?',
    answer:
      'There is no fee for the community or the workshop. The $50 deposit is only for desk access. You do not need it to claim a workshop seat.',
  },
  {
    question: 'Why the $50 deposit?',
    answer: 'It’s a deposit into your own BingX account, not a fee, and it gives you desk access.',
  },
  {
    question: 'Are trade setups guaranteed to win?',
    answer: 'No. Trading involves real risk, and past results don’t guarantee future outcomes.',
  },
];

export default function JumpstartPage() {
  return (
    <>
      <header className="bar">
        <a href="/" className="brand">
          <Image src="/brand/mark.svg" alt="" width={130} height={120} unoptimized />
          Mazal
        </a>
        <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="jp-discord" aria-label="Join Mazal on Discord">
          <svg width="22" height="18" viewBox="0 0 24 20" fill="none" aria-hidden="true">
            <path
              d="M19.5 2.5C18 1.8 16.4 1.3 14.7 1c-.2.4-.5 1-.6 1.4-1.8-.3-3.5-.3-5.3 0-.2-.4-.4-1-.6-1.4-1.7.3-3.3.8-4.8 1.5C.6 7 -.3 11.4.1 15.8c1.9 1.4 3.7 2.2 5.5 2.8.4-.6.8-1.3 1.1-2-.6-.2-1.2-.5-1.7-.9.1-.1.3-.2.4-.3 3.4 1.6 7.1 1.6 10.4 0 .1.1.3.2.4.3-.5.4-1.1.7-1.7.9.3.7.7 1.4 1.1 2 1.8-.6 3.6-1.4 5.5-2.8.5-5.1-.8-9.5-3.6-13.3ZM8 12.9c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.9 2.1-1.9 2.1Zm8 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.9 2.1-1.9 2.1Z"
              fill="currentColor"
            />
          </svg>
          Discord
        </a>
      </header>

      <main>
        <WorkshopHero
          headline="Go from zero to your first trade, in one sitting."
          fit={[9.99, 6.4]}
          subline="The Beginner Trading Jumpstart is a free, live workshop by Mazal, powered by GN Club. No jargon, no scammy FB groups."
          note="No experience needed. Small batches. 24 partners."
          ctaLabel="Claim your free seat"
          photos={PHOTOS}
        />

        <section className="band trio" id="more">
          <Points
            title="Is this for you?"
            items={[
              'Never traded before, not even once',
              'Curious about crypto, don’t know where to start',
              'Want to learn the right way, not from a random FB group',
            ]}
          />
          <div>
            <h2>What’s inside Mazal</h2>
            <div className="jp-inside">
              <div>
                <h3>Free</h3>
                <p>joining needs no deposit</p>
                <ul>
                  {FREE.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <div>
                <h3>Desk access</h3>
                <p>needs your $50 deposit</p>
                <ul>
                  {DESK.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            </div>
            <p className="wnote">*No setup or alert guarantees profit.</p>
          </div>
          <div>
            <h2>We never touch your $50.</h2>
            <p className="wsub">It stays in your own BingX account the whole time, 0% held by Mazal. There is no fee for the workshop itself. The deposit is for desk access.</p>
          </div>
        </section>

        <section className="band trio">
          <HowItWorks
            steps={[
              { title: 'Fill up the form', body: 'The workshop is free.' },
              { title: 'Get your slot', body: 'We confirm your workshop slot.' },
            ]}
            deposit={{ title: 'Want desk access?', body: 'Deposit $50 USD with code JOINMAZAL and add your proof.' }}
          />
          <div id="signup">
            <h2>Claim your seat</h2>
            <p className="wsub">Small batches. Once a session fills, applications close.</p>
            <SignupForm workshopType="jumpstart" />
          </div>
          <WorkshopFAQ items={QUESTIONS} />
        </section>
      </main>

      <Footer>
        <p className="frisk">
          Trading cryptocurrencies and other financial instruments involves substantial risk and may
          result in the loss of your entire capital. The $50 USD deposit referenced on this page stays in
          your own BingX account at all times. Mazal never collects, holds, or has access to your funds.
          Content shared in this workshop is for educational purposes only and does not constitute
          financial, investment, or trading advice. Past performance does not guarantee future results.
          Always do your own research and consult a licensed financial advisor before making investment
          decisions.
        </p>
      </Footer>
      <StickyJoinBar label="Claim your free seat" />
    </>
  );
}
