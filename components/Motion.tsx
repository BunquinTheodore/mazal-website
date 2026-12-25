'use client';

import { useEffect } from 'react';

/**
 * Starts public/brand/motion.js, the same file as on the homepage: it ends the loading screen and brings blocks in as they
 * come onto the screen. Only after React has taken the page over, because that script changes elements React compares first.
 */
export default function Motion() {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = '/brand/motion.js';
    // Without it the loading screen goes away at once, and the page is simply there.
    script.onerror = () => document.documentElement.classList.add('ld-open', 'ld-done');
    document.head.append(script);
  }, []);
  return <link rel="preload" href="/brand/motion.js" as="script" />;
}
