import type { Metadata } from 'next';
import Image from 'next/image';
import SignupForm from '@/components/workshop/SignupForm';
import Reveal from '@/components/Reveal';
import './jumpstart.css';

export const metadata: Metadata = {
  title: 'Free Beginner Trading Jumpstart | MAZAL',
  description:
    'Go from zero to your first trade, in one sitting. Join the free MAZAL Beginner Trading Jumpstart, powered by GN Club.',
};

const DISCORD_URL = 'https://discord.com/invite/joinmazal';
const X_URL = 'https://x.com/joinmazal';

export default function JumpstartPage() {
  return (
    <div className="jp-page">
      <header className="bar jp-bar">
        <a href="/" className="brand" aria-label="Mazal home">
          <Image src="/brand/mark.svg" alt="" width={130} height={120} unoptimized />
          azal
        </a>
        <span className="jp-tag">A GN Club Community</span>
        <a
          href={DISCORD_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="jp-discord"
          aria-label="Join MAZAL on Discord"
        >
          <svg width="22" height="18" viewBox="0 0 24 20" fill="none" aria-hidden="true">
            <path
              d="M19.5 2.5C18 1.8 16.4 1.3 14.7 1c-.2.4-.5 1-.6 1.4-1.8-.3-3.5-.3-5.3 0-.2-.4-.4-1-.6-1.4-1.7.3-3.3.8-4.8 1.5C.6 7 -.3 11.4.1 15.8c1.9 1.4 3.7 2.2 5.5 2.8.4-.6.8-1.3 1.1-2-.6-.2-1.2-.5-1.7-.9.1-.1.3-.2.4-.3 3.4 1.6 7.1 1.6 10.4 0 .1.1.3.2.4.3-.5.4-1.1.7-1.7.9.3.7.7 1.4 1.1 2 1.8-.6 3.6-1.4 5.5-2.8.5-5.1-.8-9.5-3.6-13.3ZM8 12.9c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.9 2.1-1.9 2.1Zm8 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.9 2.1-1.9 2.1Z"
              fill="currentColor"
            />
          </svg>
        </a>
      </header>

      <main>
        {/* HERO: photo behind, copy on top */}
        <div className="jp-hero">
          <Image
            src="/assets/images/asset-007.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="jp-hero-photo"
          />
          <div className="jp-hero-body">
            <p className="eyebrow">The Beginner Trading Jumpstart</p>
            <h1>
              Go From Zero to Your
              <br />
              <span className="g">First Trade, in One Sitting</span>
            </h1>
            <p className="jp-subline">
              A free, live beginner workshop by <strong>MAZAL</strong>, powered by GN Club. No jargon, no
              scammy FB groups.
            </p>
            <a href="#signup" className="btn">
              CLAIM YOUR FREE SEAT →
            </a>
            <ul className="jp-trust-row">
              <li>0% held by MAZAL</li>
              <li>No experience needed</li>
              <li>Small batches</li>
            </ul>
          </div>
        </div>

        {/* COMPACT PROOF ROW */}
        <div className="jp-section">
          <div className="stat">
            <b>24</b>
            <span>partners</span>
          </div>
        </div>

        {/* WHO IT'S FOR */}
        <Reveal as="div" className="jp-section rv">
          <h2>Is This for You?</h2>
          <ul className="ticks jp-rows">
            <li>Never traded before, not even once</li>
            <li>Curious about crypto, don&rsquo;t know where to start</li>
            <li>Want to learn the right way, not from a random FB group</li>
          </ul>
        </Reveal>

        {/* VALUE STACK: free vs exclusive */}
        <Reveal as="div" className="jp-section rv">
          <h2>What&rsquo;s Inside Mazal</h2>
          <div className="jp-value-group">
            <div className="jp-value-head">
              <h3>Free</h3>
              <span>joining needs no deposit</span>
            </div>
            <ul className="chips">
              <li>Daily market analysis</li>
              <li>8-part workshop</li>
              <li>Discord community</li>
              <li>Events &amp; meetups</li>
              <li>Partner perks</li>
            </ul>
          </div>
          <div className="jp-value-group">
            <div className="jp-value-head">
              <h3>Desk Access</h3>
              <span>needs your $50 deposit</span>
            </div>
            <ul className="chips jp-desk">
              <li>Elite trader access</li>
              <li>Trade setups &amp; alerts*</li>
              <li>Jobs &amp; referrals</li>
              <li>Live trading sessions</li>
              <li>Mentorship &amp; 1-on-1 tips</li>
              <li>Priority support</li>
              <li>Early access</li>
              <li>Elite badge</li>
              <li>Merch giveaway</li>
            </ul>
            <p className="hint">*No setup or alert guarantees profit.</p>
          </div>
        </Reveal>

        {/* HOW IT WORKS */}
        <Reveal as="div" className="jp-section rv">
          <h2>How It Works</h2>
          <ol className="jp-rows jp-steps">
            <li>
              <b>01</b>
              <span>Fill up the form below. The workshop is free</span>
            </li>
            <li>
              <b>02</b>
              <span>Get your workshop slot confirmed</span>
            </li>
            <li>
              <b>03</b>
              <span>
                For desk access, deposit $50 USD with code <strong>JOINMAZAL</strong> and add your proof
              </span>
            </li>
          </ol>
        </Reveal>

        {/* GUARANTEE + KEY MESSAGE */}
        <Reveal as="div" className="jp-section rv">
          <div className="jp-guarantee">
            <p className="jp-statement">We Never Touch Your $50</p>
            <p>
              It stays in your own BingX account the whole time. There is no fee for the workshop itself; the
              deposit is for desk access.
            </p>
          </div>
        </Reveal>

        {/* PHOTO STRIP */}
        <Reveal as="div" className="jp-section rv">
          <div className="jp-photo-strip">
            <Image src="/assets/images/asset-086.jpg" alt="" fill sizes="(max-width: 820px) 100vw, 768px" />
            <span>Real People, Real Reps</span>
          </div>
        </Reveal>

        {/* SIGN-UP */}
        <section id="signup" className="jp-section">
          <p className="eyebrow">MAZAL x GN Club</p>
          <h2>Claim Your Seat</h2>
          <p className="jp-urgency">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
              <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Small batches. Once a session fills, applications close.
          </p>
          <SignupForm workshopType="jumpstart" />
        </section>

        {/* FAQ */}
        <Reveal as="div" className="jp-section rv">
          <h2>FAQ</h2>
          <div className="jp-rows">
            <div>
              <h3>Is It Really Free?</h3>
              <p>
                There is no fee for the community or the workshop. The $50 deposit is only for desk access. You do not need it to claim a workshop seat.
              </p>
            </div>
            <div>
              <h3>Why the $50 Deposit?</h3>
              <p>
                It&rsquo;s a deposit into your own BingX account, not a fee, and it gives you desk
                access.
              </p>
            </div>
            <div>
              <h3>Are Trade Setups Guaranteed to Win?</h3>
              <p>
                No. Trading involves real risk, and past results don&rsquo;t guarantee future outcomes.
              </p>
            </div>
          </div>
        </Reveal>

        {/* REPEAT CTA */}
        <Reveal as="div" className="jp-section rv center">
          <a href="#signup" className="btn">
            CLAIM YOUR FREE SEAT →
          </a>
        </Reveal>
      </main>

      {/* DISCLAIMER + FOOTER */}
      <footer className="jp-footer">
        <p>
          Trading cryptocurrencies and other financial instruments involves substantial risk and may
          result in the loss of your entire capital. The $50 USD deposit referenced on this page stays in
          your own BingX account at all times. MAZAL never collects, holds, or has access to your funds.
          Content shared in this workshop is for educational purposes only and does not constitute
          financial, investment, or trading advice. Past performance does not guarantee future results.
          Always do your own research and consult a licensed financial advisor before making investment
          decisions.
        </p>
        <div className="jp-footer-meta">
          <span>MAZAL</span>
          <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer">
            Discord
          </a>
          <a href={X_URL} target="_blank" rel="noopener noreferrer">
            @JoinMazal
          </a>
          <span>Powered by GN Ventures</span>
        </div>
      </footer>

      {/* FOLLOWS ALONG AT THE BOTTOM */}
      <div className="jp-sticky">
        <div className="jp-sticky-in">
          <p>
            Free beginner workshop
            <span>Small batches</span>
          </p>
          <a href="#signup" className="btn">
            CLAIM SEAT →
          </a>
        </div>
      </div>
    </div>
  );
}
