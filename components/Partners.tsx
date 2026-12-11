import InView from '@/components/home/InView';
import '@/components/home/home.css';

const COMMUNITY_PARTNERS = [
  { name: 'Comunicado', src: '/assets/images/partners/comunicado.png' },
  { name: 'BB', src: '/assets/images/partners/bbb.png' },
  { name: 'Cryptita Plays', src: '/assets/images/partners/cryptita-plays.png' },
  { name: 'CWDF', src: '/assets/images/partners/cwdf.png' },
  { name: 'The Fourtune Group', src: '/assets/images/partners/fourtune-group.png' },
  { name: 'Gainers Ground', src: '/assets/images/partners/gainers-ground.png' },
  { name: 'HB', src: '/assets/images/partners/hb.png' },
  { name: 'Icarus Falls', src: '/assets/images/partners/icarus-falls.png' },
  { name: 'James 3.0', src: '/assets/images/partners/james3.png' },
  { name: 'Market Footprints', src: '/assets/images/partners/market-footprints.png' },
  { name: 'Mazal Traders', src: '/assets/images/partners/mazal-traders.png' },
  { name: 'M', src: '/assets/images/partners/m-brand.png' },
  { name: 'Nexus Grid', src: '/assets/images/partners/nexus-grid.png' },
  { name: 'ACD', src: '/assets/images/partners/acd.png' },
  { name: 'The Chaos House', src: '/assets/images/partners/chaos-house.png' },
  { name: 'Triad', src: '/assets/images/partners/triad.png' },
  { name: 'Twilight', src: '/assets/images/partners/twilight.png' },
  { name: 'Community partner', src: '/assets/images/partners/fist.png' },
  { name: 'Trading Pod', src: '/assets/images/partners/trading-pod.png' },
  { name: 'Community partner', src: '/assets/images/partners/eagle.png' },
  { name: 'TS', src: '/assets/images/partners/ts.png' },
  { name: 'Trading Republic', src: '/assets/images/partners/trading-republic.png' },
  { name: 'Wave3', src: '/assets/images/partners/wave3.png' },
  { name: 'Web3 Bulacan', src: '/assets/images/partners/web3-bulacan.png' },
];

/** Community partner logos as one slow marquee that only runs while on screen. */
export default function Partners() {
  return (
    <div id="partners" className="hx-partners">
      <div className="wrap hx-partners-head">
        <p className="hx-label">Communities and brands we work with</p>
        <p className="hx-count">{COMMUNITY_PARTNERS.length} community partners</p>
      </div>
      <InView className="hx-marquee">
        {[0, 1].map((copy) => (
          <ul className="hx-marquee-track" aria-hidden={copy === 1 || undefined} key={copy}>
            {COMMUNITY_PARTNERS.map((p, i) => (
              <li className="hx-logo" key={`${p.name}-${i}`}>
                <img src={p.src} alt={copy === 1 ? '' : p.name} loading="lazy" width={72} height={72} />
                <span>{p.name}</span>
              </li>
            ))}
          </ul>
        ))}
      </InView>
    </div>
  );
}
