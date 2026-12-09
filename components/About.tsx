import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import PhotoArc from '@/components/PhotoArc';

const PHOTOS = [
  { src: '/assets/images/asset-008.jpg' },
  { src: '/assets/images/asset-009.jpg' },
  { src: '/assets/images/asset-010.jpg' },
  { src: '/assets/images/asset-011.jpg' },
  { src: '/assets/images/asset-012.jpg' },
  { src: '/assets/images/asset-013.jpg' },
  { src: '/assets/images/asset-014.jpg' },
  { src: '/assets/images/asset-015.jpg' },
];

export default function About() {
  return (
    <section id="about">
      <Reveal as="div" className="wrap center rv">
        <span className="eyebrow">Why MAZAL</span>
        <h2 className="fn-heading"><Words>Signals give you trades. <span className="g">MAZAL helps you build a system.</span></Words></h2>
        <p className="sub">A community first, a classroom second. Beginners and experienced traders share one table.</p>
      </Reveal>
      <Reveal as="div" className="wrap aboutgrid rv">
        <div className="card"><h3>A system, not signals</h3><p>Analyst setups come with the reward to risk written on each and the reasoning shared, so you learn why, not only what.</p></div>
        <div className="card"><h3>Learn free, first</h3><p>Joining, lessons, workshops and events are free, because good fortune grows when it&rsquo;s shared. Setups and mentorship need a funded account.</p></div>
        <div className="card"><h3>Real people</h3><p>Different communities and brands learn together in person and online, with real events, monthly coffee meetups and a Discord that answers back.</p></div>
      </Reveal>
      <Reveal as="div" className="rv">
        <PhotoArc photos={PHOTOS} />
      </Reveal>
    </section>
  );
}
