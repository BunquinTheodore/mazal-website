'use client';

import { useEffect, useRef, useState } from 'react';

const DURATION = 1100;
/** The loading screen starts to clear .62 s in (.ld in app/globals.css). */
const COVERED_UNTIL = 600;

/**
 * A number that counts up once as it comes into view. The page's HTML holds the real number, so it is right without
 * JavaScript, and a number that people can already read is never set back to zero.
 */
export default function Counter({ to, prefix = '', suffix = '' }: { to: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [value, setValue] = useState(to);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const loader = document.querySelector('.ld');
    const time = loader?.getAnimations().find((a) => (a as CSSAnimation).animationName === 'ld')?.currentTime;
    // It is there but off to the side when people come from another page of the site.
    const covered = typeof time === 'number' && time < COVERED_UNTIL && loader?.getBoundingClientRect().left === 0;
    if (!covered && el.getBoundingClientRect().top < innerHeight) return;

    let frame = 0;
    setValue(0);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now() + (covered ? COVERED_UNTIL + 100 - time : 0);
        const tick = (now: number) => {
          const p = Math.min(1, Math.max(0, (now - start) / DURATION));
          setValue(Math.round(to * (1 - (1 - p) ** 3)));
          if (p < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to]);

  return (
    <span ref={ref}>
      {prefix}
      {value}
      {suffix}
    </span>
  );
}
