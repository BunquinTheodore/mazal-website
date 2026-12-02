import Image from 'next/image';
import Link from 'next/link';
import { checkHref } from '@/components/funnel/links';

export default function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="fgrid">
          <div>
            <div className="fbrand">
              <Image src="/assets/images/asset-006.png" alt="" width={130} height={120} />
              MAZAL
            </div>
            <p>A trading community where all communities unite and meet. Free to join. Good fortune, shared.</p>
          </div>
          <div>
            <h4>Community</h4>
            <a href={checkHref('footer')}>Money Check</a>
            <Link href="/upskill">Upskill in Crypto Trading</Link>
            <a href="https://discord.com/invite/joinmazal" target="_blank" rel="noopener">Discord</a>
            <a href="https://facebook.com/joinmazal" target="_blank" rel="noopener">Facebook: @joinmazal</a>
            <a href="https://instagram.com/joinmazal" target="_blank" rel="noopener">Instagram: @joinmazal</a>
            <a href="https://x.com/joinmazal" target="_blank" rel="noopener">X: @joinmazal</a>
          </div>
          <div>
            <h4>Contact</h4>
            <a href="https://discord.com/invite/joinmazal" target="_blank" rel="noopener">Message us on Discord</a>
            <a href="https://facebook.com/joinmazal" target="_blank" rel="noopener">DM on Facebook</a>
          </div>
          <div>
            <h4>Legal</h4>
            <a href="#risk">Risk Disclaimer</a>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
          </div>
        </div>
        <div id="risk">
          <strong style={{ color: 'var(--t2)' }}>Risk Disclaimer:</strong> Trading cryptocurrencies, gold, and
          other financial instruments involves substantial risk and may result in the loss of your entire
          capital. Content shared within the MAZAL community (including analysis, setups, recaps, and
          workshop material) is for educational purposes only and does not constitute financial, investment,
          or trading advice. Past performance does not guarantee future results. Always do your own research
          and consult a licensed financial advisor before making investment decisions.
        </div>
        <div className="legal">
          <span>© 2026 Mazal Community. All rights reserved.</span>
          <span>discord.gg/joinmazal · @joinmazal</span>
        </div>
      </div>
    </footer>
  );
}
