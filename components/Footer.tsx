import type { ReactNode } from 'react';
import Image from 'next/image';
import { checkHref } from '@/components/funnel/links';

/** The footer of every page, the same as on the homepage. A page with something to add, such as its risk text, passes it: it goes on top. */
export default function Footer({ children }: { children?: ReactNode }) {
  return (
    <footer>
      <div className="wrap">
        {children}
        <a className="brand" href="/#home" aria-label="Mazal, homepage">
          <Image src="/brand/mark.svg" alt="" width={130} height={120} unoptimized />
          Mazal
        </a>
        <nav aria-label="More">
          <a href="https://discord.com/invite/joinmazal" target="_blank" rel="noopener">Discord</a>
          <a href="https://facebook.com/joinmazal" target="_blank" rel="noopener">Facebook</a>
          <a href="https://instagram.com/joinmazal" target="_blank" rel="noopener">Instagram</a>
          <a href="https://x.com/joinmazal" target="_blank" rel="noopener">X</a>
          <a href="/#faq">Questions</a>
          <a href="/upskill">Upskill</a>
          <a href="/gn-club">GN Club</a>
          <a href={checkHref('footer')}>Money Check</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </nav>
        <p>
          Education only, not financial advice. Trading can lose you money. We never ask for passwords, seed phrases or
          wallet access. Powered by GN VENTURES.
        </p>
      </div>
    </footer>
  );
}
