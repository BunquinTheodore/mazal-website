'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

/** Eased wheel scrolling, like the Clearpath template. Skipped under reduced motion; touch scrolling stays native. */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      anchors: { offset: -84 },
      // Leave wheel scrolling alone while the welcome screen is up, and inside anything marked data-lenis-prevent.
      prevent: (node: Element) =>
        document.documentElement.hasAttribute('data-onb') || node.closest('[data-lenis-prevent]') !== null,
    });
    let frame = requestAnimationFrame(function raf(time: number) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    });
    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, []);
  return null;
}
