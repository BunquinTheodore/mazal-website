import FirstScreen, { ScrollDown } from '@/components/FirstScreen';
import type { Photo } from '@/components/PhotoShow';
import EventPhotos from './EventPhotos';

const PHOTOS: Photo[] = [
  {
    src: '/assets/images/asset-007.jpg',
    caption: 'Bull vs Bear',
    alt: 'A room full of traders posing with Paradex, GN Club and Bull vs Bear flags',
  },
  {
    src: '/assets/images/asset-015.jpg',
    caption: 'OKX Trading Competition',
    alt: 'A large group around the 1000 USDC winner board, in front of OKX and GN Club screens',
  },
  {
    src: '/assets/images/asset-092.jpg',
    caption: 'Community Podcast',
    alt: 'A man speaking into a microphone on a sofa, next to a woman',
  },
];

export default function GNHero() {
  return (
    <FirstScreen
      fit={[10.48, 5.87]}
      picture={<EventPhotos photos={PHOTOS} shape="3 / 2" label="Photos of our events" sizes="(max-aspect-ratio: 1/1) 100vw, (max-width: 1735px) 620px, 900px" preload />}
      facts={<><b>50+</b> partner communities. Events hosted and organized at <b>TOKEN2049</b> and <b>Amsterdam Web3</b>.</>}
    >
      <h1>The events behind Mazal.</h1>
      <p className="wsub">
        GN Club powers Mazal, one of the most connected and established community networks in the Philippine Web3
        scene. We deliver the country&rsquo;s first live trading events, nationwide education programs, large scale
        activations, and flagship level experiences.
      </p>
      <div className="herobtns">
        <a className="btn" href="#gn-partner">Partner with us</a>
        <a className="btn ghost" href="#gn-portfolio">View portfolio</a>
        <ScrollDown href="#gn-portfolio" />
      </div>
    </FirstScreen>
  );
}
