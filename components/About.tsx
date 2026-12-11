import Reveal from '@/components/Reveal';
import Words from '@/components/Words';
import PhotoArc from '@/components/PhotoArc';
import Partners from '@/components/Partners';
import '@/components/home/home.css';

const PHOTOS = [
  { src: '/assets/images/asset-008.jpg' },
  { src: '/assets/images/asset-009.jpg' },
  { src: '/assets/images/asset-010.jpg' },
  { src: '/assets/images/asset-011.jpg' },
  { src: '/assets/images/asset-012.jpg' },
  { src: '/assets/images/asset-013.jpg' },
  { src: '/assets/images/community-pickleball.jpg' },
  { src: '/assets/images/asset-015.jpg' },
];

const POINTS = [
  {
    title: 'A system, not signals',
    body: 'Analyst setups come with the reward to risk written on each and the reasoning shared, so you learn why, not only what.',
  },
  {
    title: 'Learn free, first',
    body: 'Joining, lessons, workshops and events are free, because good fortune grows when it is shared. Setups and mentorship need a funded account.',
  },
  {
    title: 'Real people',
    body: 'Different communities and brands learn together in person and online, with real events, monthly coffee meetups and a Discord that answers back.',
  },
] as const;

/** Why MAZAL, who is behind it, the photo wall and the partner logos, as one chapter. */
export default function About() {
  return (
    <section id="about" className="hx-dark hx-about">
      <div className="wrap">
        <Reveal as="div" className="rv hx-intro">
          <div>
            <p className="hx-label">Why MAZAL</p>
            <h2 className="hx-h2">
              <Words>
                Signals give you trades. <span className="g">MAZAL helps you build a system.</span>
              </Words>
            </h2>
          </div>
          <div className="hx-intro-side">
            <p className="hx-lede">
              MAZAL, meaning good fortune, is a Philippine trading community powered by GN Club. A community first, a
              classroom second. Beginners and experienced traders share one table.
            </p>
            <p className="hx-body">
              Our analysts publish setups with the reward to risk written on each, and trade recaps go up openly in the
              Discord, including what did not work.
            </p>
          </div>
        </Reveal>
        <Reveal as="ol" className="rv hx-cols hx-stagger">
          {POINTS.map((point, i) => (
            <li key={point.title} style={{ ['--i' as string]: i }}>
              <span className="hx-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <h3>{point.title}</h3>
              <p>{point.body}</p>
            </li>
          ))}
        </Reveal>
      </div>
      <Reveal as="div" className="rv hx-arc">
        <PhotoArc photos={PHOTOS} />
      </Reveal>
      <Partners />
    </section>
  );
}
