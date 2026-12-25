import FirstScreen, { ScrollDown } from '@/components/FirstScreen';
import PhotoShow, { type Photo } from '@/components/PhotoShow';

type Props = {
  headline: string;
  /** The width of the headline, see FirstScreen. */
  fit: [across: number, column: number];
  subline: string;
  /** The small line at the foot of the first screen. */
  note?: string;
  ctaLabel?: string;
  photos: Photo[];
};

const DEPOSIT_NOTE = 'There is no fee for the workshop. The $50 deposit is for desk access, and it stays in your own BingX account.';

/** The first screen of /workshop, /live and /jumpstart: what it is, one button, and photos beside it. */
export default function WorkshopHero({ headline, fit, subline, note = DEPOSIT_NOTE, ctaLabel = 'Join Now', photos }: Props) {
  return (
    <FirstScreen
      fit={fit}
      picture={<PhotoShow photos={photos} label="Photos from past events" note="From past events" sizes="(max-aspect-ratio: 1/1) 100vw, (max-width: 1735px) 620px, 900px" preload />}
      facts={note}
    >
      <h1>{headline}</h1>
      <p className="wsub">{subline}</p>
      <div className="herobtns">
        <a className="btn" href="#signup">{ctaLabel}</a>
        <ScrollDown href="#more" />
      </div>
    </FirstScreen>
  );
}
