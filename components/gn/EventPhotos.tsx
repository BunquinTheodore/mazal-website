'use client';

import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import PhotoShow from '@/components/PhotoShow';

type Props = ComponentProps<typeof PhotoShow> & {
  /** Width / height of the frame. A photo of another shape stands whole on the dark panel, none is cut. */
  shape: string;
};

/**
 * The slideshow of one event. Many are on the screen at once, so only the row in the middle of it moves and the others
 * hold their photo. See .gc-photos in app/gn-club/gn-club.css.
 */
export default function EventPhotos({ shape, ...show }: Props) {
  const box = useRef<HTMLDivElement | null>(null);
  const [turn, setTurn] = useState(false);

  useEffect(() => {
    const block = box.current?.closest('li, section');
    if (!block) return;
    // The screen, narrowed down to the line across its middle.
    const watch = new IntersectionObserver(([entry]) => setTurn(entry.isIntersecting), { rootMargin: '-50% 0px' });
    watch.observe(block);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={box} className="gc-photos" style={{ '--shape': shape } as CSSProperties} data-turn={turn || undefined}>
      <PhotoShow {...show} />
    </div>
  );
}
