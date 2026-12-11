'use client';

import { useEffect, useRef, ReactNode } from 'react';

/**
 * Toggles a `live` class while the element is on screen, so CSS loops
 * (marquees, line drawings) only run when someone can see them.
 */
export default function InView({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        el.classList.toggle('live', entry.isIntersecting);
        if (entry.isIntersecting) el.classList.add('seen');
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
