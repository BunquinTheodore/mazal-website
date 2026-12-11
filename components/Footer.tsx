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
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
          </div>
        </div>
        <div className="legal">
          <span>© 2026 Mazal Community. All rights reserved.</span>
          <span>discord.gg/joinmazal · @joinmazal</span>
        </div>
      </div>
    </footer>
  );
}
