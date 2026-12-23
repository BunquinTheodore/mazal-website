import gift from '@/public/glass/gift.webp';
import giftSmall from '@/public/glass/gift-640.webp';
import mark from '@/public/glass/mark.webp';
import markSmall from '@/public/glass/mark-600.webp';

export type GiftState = 'shut' | 'ajar' | 'open';

// How wide each picture is on screen. Phones are told a little less, so they take the small files.
const GIFT_SIZES = '(min-width: 900px) 40vw, 50vw';
const MARK_SIZES = '(min-width: 900px) 28vw, 36vw';

// The line along the ribbon, the same one as the clip paths in globals.css.
const CUT = '612,180 573,235 538,265 523,540 491,880 483,1025 334,1088';

const PICTURE = {
  src: gift.src,
  srcSet: `${giftSmall.src} ${giftSmall.width}w, ${gift.src} ${gift.width}w`,
  sizes: GIFT_SIZES,
  width: gift.width,
  height: gift.height,
  alt: '',
};

/**
 * The glass gift. It is one render shown twice, cut along its own ribbon, so it can come ajar
 * and open. At rest the two halves overlap and the cut cannot be seen. The glass M waits inside
 * and is only downloaded once `filled` says it may be needed.
 */
export default function Gift({ state, filled }: { state: GiftState; filled: boolean }) {
  return (
    <div className="glass gift" data-state={state} aria-hidden="true">
      <div className="gift-box">
        {filled && (
          <img
            className="gift-mark"
            src={mark.src}
            srcSet={`${markSmall.src} ${markSmall.width}w, ${mark.src} ${mark.width}w`}
            sizes={MARK_SIZES}
            width={mark.width}
            height={mark.height}
            alt=""
          />
        )}
        {/* The light in the gap while the gift is ajar, split into colours at its edges like the render. */}
        <svg className="gift-light" viewBox="0 0 1012 1200">
          <polyline points={CUT} stroke="#38b6ff" transform="translate(-5)" />
          <polyline points={CUT} stroke="#ff9d3c" transform="translate(5)" />
          <polyline points={CUT} stroke="#fafafa" />
        </svg>
        {/* Plain img with ready-made sizes: nothing goes through the image optimizer. */}
        <img className="gift-half gift-left" fetchPriority="high" {...PICTURE} />
        <img className="gift-half gift-right" {...PICTURE} />
      </div>
    </div>
  );
}
