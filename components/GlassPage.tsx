import type { ReactNode } from 'react';
import '@/app/discord/discord.css';

type Props = {
  children: ReactNode;
  /** Shown under the first screen. */
  below?: ReactNode;
};

/** The black page with the Mazal logo and one glass M, used by /discord, /lessons and /stop. */
export default function GlassPage({ children, below }: Props) {
  return (
    <main className={below ? 'dj dj-long' : 'dj'}>
      <div className="bar only">
        <a className="brand" href="/" aria-label="Mazal, home">
          <svg viewBox="0 0 626 577" aria-hidden="true"><polygon points="0,0 183,0 313,380 441,0 626,0 626,214 581,214 581,330 626,330 626,577 0,577 0,330 44,330 44,214 0,214" fill="currentColor" /></svg>
          <span>mazal</span>
        </a>
      </div>
      <div className="dj-body">
        <img className="dj-glass" src="/brand/img/g_m.webp" width="984" height="1200" alt="" />
        <div className="dj-copy">{children}</div>
      </div>
      {below}
    </main>
  );
}
