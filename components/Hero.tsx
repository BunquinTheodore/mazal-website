import Image from 'next/image';
import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import { checkHref, DISCORD_URL } from '@/components/funnel/links';
import MetalLink from '@/components/metal/MetalLink';

export default function Hero() {
  return (
    <header className="hero" id="top">
      <div className="wrap herogrid">
        <Reveal as="div" className="rv">
          <h1><Words>Is your money <span className="g">working,</span> or just sitting?</Words></h1>
          <p className="sub">Take the free Money Check. Fifteen questions, about three minutes, and you get your own numbers and one first step.</p>
          <div className="herobtns">
            <MetalLink href={checkHref('home-hero')}>Take the Money Check</MetalLink>
            <a className="btn dark" href={DISCORD_URL} target="_blank" rel="noopener">Join the free Discord</a>
          </div>
        </Reveal>
        {/* Not wrapped in Reveal: this is the LCP element, so it must paint
            immediately instead of waiting on hydration + IntersectionObserver. */}
        <div className="heroimg">
          <div className="heroimg-inner">
            <Image
              src="/assets/images/asset-007.jpg"
              alt="MAZAL community members at a live event"
              width={1600}
              height={1066}
              priority
              sizes="(max-width: 900px) calc(100vw - 48px), 50vw"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
