import { getImageProps } from 'next/image';
import wordmark from '@/public/images/mazal-fx-wordmark.png';
import styles from './Loader.module.css';

// The same small file as the header logo. Sharp enough at phone size, and already on its way.
const { props: small } = getImageProps({ src: wordmark, alt: '', width: 136, height: 22 });

/**
 * Loading screen. The orange FX block crosses the screen, leaves MAZAL behind it and stops as the end of
 * the wordmark. The wordmark then flies to the logo of the screen that is waiting (the welcome on a first
 * visit, the header after that) while a slanted orange edge wipes the page in. Styles only, so it leaves
 * on its own when scripts are slow or blocked.
 */
export default function Loader() {
  return (
    <div className={styles.loader} data-loader aria-hidden="true">
      <i className={styles.panel} />
      <div className={styles.word}>
        <i className={styles.block} />
        {/* Asked for first: the letters have to be there when the block passes. */}
        <picture>
          <source media="(max-width: 600px)" srcSet={small.srcSet} />
          <img src={wordmark.src} width={wordmark.width} height={wordmark.height} alt="" fetchPriority="high" decoding="sync" />
        </picture>
      </div>
    </div>
  );
}
