import Image from 'next/image';
import Link from 'next/link';
import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import { JOIN_HREF } from './links';

const STATS = [{ text: '1.5K', label: 'members' }];

export default function UpskillHero() {
  return (
    <section className="up-hero">
      <div className="wrap up-hero-grid">
        <Reveal as="div" className="rv up-hero-copy">
          <span className="eyebrow">MAZAL Community</span>
          <h1 className="up-h1">
            <Words>
              Join the top community of <span className="g">crypto traders</span>
            </Words>
          </h1>
          <p className="sub">
            Hands-on training in trading, airdrops, and Web3 jobs, inside one community. Trading carries risk.
          </p>
          <div className="herobtns">
            <Link className="btn" href={JOIN_HREF}>
              Upskill in Crypto Trading
            </Link>
          </div>
        </Reveal>

        <Reveal as="div" className="rv up-hero-photo">
          <Image
            src="/assets/images/asset-071.jpg"
            alt="MAZAL members trading on laptops with a live chart on the big screen"
            fill
            priority
            sizes="(max-width: 900px) 100vw, 50vw"
          />
          <span className="up-photo-tag">Live trading at a MAZAL session</span>
        </Reveal>
      </div>

      <Reveal as="div" className="wrap rv up-proof">
        <p className="up-proof-lead">The same community that gave multiple success stories</p>
        <div className="up-stats">
          {STATS.map((s) => (
            <div className="stat up-stat" key={s.label}>
              <b>{s.text}</b>
              <span className="up-stat-label">{s.label}</span>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
