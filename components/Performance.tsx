import Image from 'next/image';
import Reveal from '@/components/Reveal';
import AutoVideo from '@/components/AutoVideo';
import Words from '@/components/Words';
import Counter from '@/components/Counter';

export default function Performance() {
  return (
    <section id="performance">
      <Reveal as="div" className="wrap center rv">
        <span className="eyebrow">Performance &amp; milestones</span>
        <h2>
          <Words>
            The community, <span className="g">in numbers</span>
          </Words>
        </h2>
      </Reveal>
      <Reveal as="div" className="wrap rv">
        <div className="stats">
          <div className="stat"><b><Counter to={0} prefix="₱" /></b><span>Fee to join the community</span></div>
          <div className="stat"><b><Counter to={8} suffix=" Part" /></b><span>Free beginner trading workshop</span></div>
          <div className="stat"><b>Weekly</b><span>Live sessions &amp; community events</span></div>
        </div>
        <div className="perf-card">
          <div className="perf-text">
            <h3>Trade recaps</h3>
            <p>Trade recaps and trade breakdowns are shared openly in the Discord: what worked, what didn&apos;t, and why.</p>
          </div>
          <div className="perf-media-row">
            <div className="perf-vid-frame">
              <AutoVideo src="/assets/images/asset-021.mp4" poster="/assets/images/asset-021-poster.jpg" />
            </div>
            <div className="perf-vid-frame">
              <Image
                src="/assets/images/asset-036.png"
                alt="MAZAL weekly trading schedule"
                width={940}
                height={788}
                sizes="(max-width: 900px) 90vw, 45vw"
                style={{ height: 'auto', aspectRatio: '940 / 788' }}
              />
            </div>
          </div>
        </div>
        <div className="disc">Disclaimer: Results shared by the community are for education only and are not typical or guaranteed. Trading involves substantial risk of loss. Nothing in this community is financial advice, always do your own research and never trade money you can&apos;t afford to lose.</div>
      </Reveal>
    </section>
  );
}
