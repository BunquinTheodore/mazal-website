'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';

type Photo = { src: string };

const MAX_TURN = 34; // degrees of tilt at the screen edge

/**
 * A strip of photos that bows like a curved wall: cards face you in the middle and turn away toward the
 * edges (the Studio Gallery look). The strip is pinned while you scroll, so every photo passes by before
 * the page moves on. Under reduced motion it is a plain row you can swipe, with no pinning.
 */
export default function PhotoArc({ photos }: { photos: readonly Photo[] }) {
  const root = useRef<HTMLDivElement | null>(null);
  const pin = useRef<HTMLDivElement | null>(null);
  const track = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = root.current;
    const stage = pin.current;
    const strip = track.current;
    if (!el || !stage || !strip) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = Array.from(strip.children) as HTMLElement[];
    let frame = 0;
    let visible = false;
    // Cached layout: where each card's centre sits, and how far the strip has to travel.
    let centers: number[] = [];
    let distance = 0;
    let stickAt = 0;
    const measure = () => {
      centers = cards.map((c) => c.offsetLeft + c.offsetWidth / 2);
      distance = Math.max(0, strip.offsetWidth - stage.clientWidth);
      stickAt = parseFloat(getComputedStyle(stage).top) || 0;
      // The extra height is the scroll the pinned strip uses up.
      el.style.height = `${stage.offsetHeight + distance}px`;
    };

    const paint = () => {
      frame = 0;
      const mid = window.innerWidth / 2;
      const rect = el.getBoundingClientRect();
      const shift = -Math.max(0, Math.min(distance, stickAt - rect.top));
      strip.style.transform = `translate3d(${shift}px,0,0)`;
      cards.forEach((card, i) => {
        const n = Math.max(-1, Math.min(1, (rect.left + centers[i] + shift - mid) / mid));
        card.style.transform = `perspective(900px) rotateY(${-n * MAX_TURN}deg) translateY(${Math.abs(n) * 14}px)`;
      });
    };
    const schedule = () => {
      if (visible && !frame) frame = requestAnimationFrame(paint);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    io.observe(el);
    window.addEventListener('scroll', schedule, { passive: true });
    const onResize = () => {
      measure();
      schedule();
    };
    window.addEventListener('resize', onResize);
    measure();
    schedule();
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="photoarc" ref={root} aria-hidden="true">
      <div className="photoarc-pin" ref={pin}>
        <div className="photoarc-track" ref={track}>
          {photos.map((photo) => (
            <div className="photoarc-card" key={photo.src}>
              <Image src={photo.src} alt="" fill sizes="660px" quality={90} loading="eager" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
