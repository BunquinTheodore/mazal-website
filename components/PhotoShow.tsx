'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

export type Photo = { src: string; alt: string; caption?: string };

/** These files end in the first 13 pixels of a grey logo strip. In a frame of 1000 by 573 the strip stays outside and the photo is whole. */
const STRIP = /asset-(019|064|086|087|088)\.jpg$/;

type Props = {
  photos: Photo[];
  /** What the set shows, for screen readers. */
  label: string;
  sizes: string;
  className?: string;
  /** Stands under every photo without a caption of its own. */
  note?: string;
  /** For the slideshow on the first screen: its first photo loads at once. */
  preload?: boolean;
};

/**
 * Photos that change by themselves. The tick under them fills while one is shown, and the end of that fill brings the
 * next one, so CSS is the only clock: it stands still off screen, under the pointer, after the pause button and with
 * reduced motion. Without JavaScript the photos are a strip to swipe through. Styles: "Slideshow" in app/globals.css.
 */
export default function PhotoShow({ photos, label, sizes, className = '', note, preload = false }: Props) {
  const box = useRef<HTMLDivElement | null>(null);
  const startX = useRef<number | null>(null);
  const startY = useRef(0);
  const [live, setLive] = useState(false);
  const [inView, setInView] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [at, setAt] = useState(0);
  const step = (by: number) => setAt((i) => (i + by + photos.length) % photos.length);

  useEffect(() => {
    setLive(true);
    const watch = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.3 });
    if (box.current) watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  if (photos.length === 0) return null;
  const many = photos.length > 1;
  const line = photos[at].caption ?? note;

  return (
    <div
      ref={box}
      className={`show ${className}`.trim()}
      role="group"
      aria-roledescription="slideshow"
      aria-label={label}
      data-live={live || undefined}
      data-run={(many && inView && !stopped) || undefined}
    >
      <div
        className="show-stage"
        onTouchStart={(e) => { startX.current = e.touches[0].clientX; startY.current = e.touches[0].clientY; }}
        onTouchEnd={(e) => {
          const moved = e.changedTouches[0].clientX - (startX.current ?? e.changedTouches[0].clientX);
          startX.current = null;
          const down = e.changedTouches[0].clientY - startY.current;
          if (live && many && Math.abs(moved) > 40 && Math.abs(moved) > Math.abs(down)) step(moved < 0 ? 1 : -1);
        }}
      >
        {photos.map((photo, i) => (
          <div className="show-item" key={photo.src} data-on={i === at || undefined} aria-hidden={(live && i !== at) || undefined}>
            <Image src={photo.src} alt={photo.alt} fill sizes={sizes} preload={preload && i === 0} style={STRIP.test(photo.src) ? { objectFit: 'cover', objectPosition: 'top' } : undefined} />
          </div>
        ))}
      </div>
      <div className="show-bar">
        {line && <p>{line}</p>}
        {many && (
          <>
            <div className="show-ticks">
              {photos.map((photo, i) => (
                <button type="button" key={photo.src} aria-label={`Photo ${i + 1} of ${photos.length}`} aria-current={i === at || undefined} onClick={() => setAt(i)}>
                  <i onAnimationEnd={() => step(1)} />
                </button>
              ))}
            </div>
            <button type="button" className="show-stop" aria-label={stopped ? 'Play the slideshow' : 'Pause the slideshow'} onClick={() => setStopped((v) => !v)}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d={stopped ? 'M4 2.5v11l9-5.5z' : 'M4 3h2.6v10H4zM9.4 3H12v10H9.4z'} fill="currentColor" />
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
