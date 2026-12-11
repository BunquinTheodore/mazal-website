'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';

type Photo = { src: string };

const MAX_TURN = 34; // degrees of tilt at the screen edge
const SPEED = 0.35; // pixels the strip moves per pixel of page scroll

/**
 * A strip of photos that bows like a curved wall: cards face you in the middle and turn away toward the
 * edges, and the strip glides sideways as the page scrolls (the Studio Gallery look). Only runs while on screen.
 * Under reduced motion it stays a flat, still row.
 */
export default function PhotoArc({ photos }: { photos: readonly Photo[] }) {
  const root = useRef<HTMLDivElement | null>(null);
  const track = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = root.current;
    const strip = track.current;
    if (!el || !strip) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = Array.from(strip.children) as HTMLElement[];
    let frame = 0;
    let visible = false;
    // Cached layout: where each card's centre sits, and the exact width of one full set (cards plus gaps).
    let centers: number[] = [];
    let period = 1;
    const measure = () => {
      centers = cards.map((c) => c.offsetLeft + c.offsetWidth / 2);
      period = cards[photos.length] ? cards[photos.length].offsetLeft - cards[0].offsetLeft : strip.scrollWidth / 2;
    };

    const paint = () => {
      frame = 0;
      const mid = window.innerWidth / 2;
      const shift = -(window.scrollY * SPEED) % period;
      strip.style.transform = `translate3d(${shift}px,0,0)`;
      const left = el.getBoundingClientRect().left;
      cards.forEach((card, i) => {
        const n = Math.max(-1, Math.min(1, (left + centers[i] + shift - mid) / mid));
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

  const doubled = [...photos, ...photos];
  return (
    <div className="photoarc" ref={root} aria-hidden="true">
      <div className="photoarc-track" ref={track}>
        {doubled.map((photo, i) => (
          <div className="photoarc-card" key={`${photo.src}-${i}`}>
            <Image src={photo.src} alt="" fill sizes="660px" quality={90} loading="eager" />
          </div>
        ))}
      </div>
    </div>
  );
}
