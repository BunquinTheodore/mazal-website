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
      // Links within a page land where scroll-padding-top in app/globals.css puts them.
      anchors: true,
      // Runs only while something moves.
      autoRaf: true,
      // Leave wheel scrolling alone while the welcome screen is up. Anything marked data-lenis-prevent is left alone too.
      prevent: () => document.documentElement.hasAttribute('data-onb'),
    });
    return () => lenis.destroy();
  }, []);
  return null;
}
