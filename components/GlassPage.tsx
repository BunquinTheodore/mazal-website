import type { ReactNode } from 'react';
import Footer from '@/components/Footer';
import Nav from '@/components/Nav';
import { INVITE_URL } from '@/lib/discordJoin';
import '@/app/discord/discord.css';

type Props = {
  children: ReactNode;
  /** Shown under the first screen. A page with more to read gets the menu and the footer too. */
  below?: ReactNode;
};

/** The black page with one glass M: /discord, /stop and the 404 page, and with something below it /lessons and /kit. */
export default function GlassPage({ children, below }: Props) {
  const body = (
    <div className="dj-body">
      <img className="dj-glass" src="/brand/img/g_m.webp" width="984" height="1200" alt="" />
      <div className="dj-copy">{children}</div>
    </div>
  );

  if (below) {
    return (
      <>
        <Nav action={{ href: INVITE_URL, label: 'Join the Discord' }} />
        <main className="dj dj-long">
          {body}
          {below}
        </main>
        <Footer />
      </>
    );
  }

  return (
    <main className="dj">
      <div className="bar only">
        <a className="brand" href="/" aria-label="Mazal, home">
          <svg viewBox="0 0 626 577" aria-hidden="true"><polygon points="0,0 183,0 313,380 441,0 626,0 626,214 581,214 581,330 626,330 626,577 0,577 0,330 44,330 44,214 0,214" fill="currentColor" /></svg>
          <span>mazal</span>
        </a>
      </div>
      {body}
    </main>
  );
}
