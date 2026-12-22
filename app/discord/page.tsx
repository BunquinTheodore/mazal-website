import type { Metadata } from 'next';
import { INVITE_URL, RESULTS, joinConfig, type JoinResult } from '@/lib/discordJoin';
import './discord.css';

// The bot's settings are read when the page is opened, not when the site is built.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Join the Discord | MAZAL',
  description: 'Join the Mazal Discord server.',
  robots: { index: false },
};

type Copy = { title: string; text: string; next: 'open' | 'retry' | 'invite' | 'none' };

const COPY: Record<JoinResult, Copy> = {
  joined: { title: "you're in.", text: 'discord added you to the mazal server. open it to finish the welcome steps.', next: 'open' },
  already: { title: "you're already in.", text: 'this discord account is a member of the mazal server.', next: 'open' },
  cancelled: { title: 'nothing changed.', text: 'you pressed cancel, so we did not add you. you can try again any time.', next: 'retry' },
  banned: { title: "this account can't join.", text: 'the mazal server has blocked this discord account. if that is a mistake, contact the team.', next: 'none' },
  full: { title: 'the server is full.', text: 'there is no free spot in the mazal server right now. please try again later.', next: 'retry' },
  limit: { title: 'your server list is full.', text: 'discord limits how many servers one account can join. leave one, then try again.', next: 'retry' },
  expired: { title: 'please try again.', text: 'the request ran out or was already used. it takes one more press.', next: 'retry' },
  error: { title: "that didn't work.", text: 'we could not add you this time. the normal invite still works.', next: 'invite' },
};

export default async function DiscordPage({ searchParams }: { searchParams: Promise<{ result?: string | string[] }> }) {
  const config = joinConfig();
  const asked = (await searchParams).result;
  const result = config ? RESULTS.find((r) => r === asked) : undefined;
  const copy = result && COPY[result];

  const login = { href: '/api/discord/login', label: copy ? 'try again' : 'join with discord' };
  const invite = { href: INVITE_URL, label: 'join the discord' };
  const open = { href: `https://discord.com/channels/${config?.guildId}`, label: 'open discord' };
  const button = !config || copy?.next === 'invite' ? invite : copy?.next === 'open' ? open : copy?.next === 'none' ? null : login;

  return (
    <main className="dj">
      <a className="dj-logo" href="/" aria-label="Mazal, home">
        <svg viewBox="0 0 626 577" aria-hidden="true"><polygon points="0,0 183,0 313,380 441,0 626,0 626,214 581,214 581,330 626,330 626,577 0,577 0,330 44,330 44,214 0,214" fill="currentColor" /></svg>
        <span>mazal</span>
      </a>
      <div className="dj-body">
        <img className="dj-glass" src="/brand/img/g_m.webp" width="984" height="1200" alt="" />
        <div className="dj-copy">
          <h1>{copy?.title ?? 'join the mazal discord.'}</h1>
          <p className="dj-lead">
            {copy?.text ?? (config ? 'this adds you to the mazal discord server. nothing else.' : 'open the invite, then follow the welcome steps in discord.')}
          </p>
          {button && <a className="dj-btn" href={button.href}>{button.label}</a>}
          {button === login && !copy && (
            <p className="dj-note">you press authorize on discord&apos;s own page. we don&apos;t see your password, email or messages.</p>
          )}
          {button === login && <a className="dj-alt" href={INVITE_URL}>or use the normal invite</a>}
        </div>
      </div>
    </main>
  );
}
