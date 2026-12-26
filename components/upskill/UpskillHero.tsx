import FirstScreen, { ScrollDown } from '@/components/FirstScreen';
import PhotoShow, { type Photo } from '@/components/PhotoShow';
import { KIT_HREF } from './links';

const PHOTOS: Photo[] = [
  { src: '/assets/images/asset-088.jpg', alt: 'A laptop with a price chart and an order book on its screen' },
  { src: '/assets/images/asset-065.jpg', alt: 'Six people around a wooden table with a laptop' },
  { src: '/assets/images/asset-078.jpg', alt: 'Five people around a wooden table, most of them waving' },
];

export default function UpskillHero() {
  return (
    <FirstScreen
      fit={[9.75, 6.23]}
      picture={<PhotoShow photos={PHOTOS} label="Photos from past events" note="From past events" sizes="(max-aspect-ratio: 1/1) 100vw, (max-width: 1735px) 620px, 900px" preload />}
      facts={(
        <>
          <b>1,500+</b>&nbsp;members. <b>500+</b>&nbsp;crypto&nbsp;signals. <b>100</b>&nbsp;TP&nbsp;(take&nbsp;profit)&nbsp;hits. Past results do not predict yours.
        </>
      )}
    >
      <h1>Join the top community of crypto traders.</h1>
      <p className="wsub">Hands-on training in trading, airdrops, and Web3 jobs, inside one community. Trading carries risk.</p>
      <div className="herobtns">
        <a className="btn" href={KIT_HREF}>Get the free kit</a>
        <ScrollDown href="#ways" />
      </div>
    </FirstScreen>
  );
}
